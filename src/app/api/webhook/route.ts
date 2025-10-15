'use server';
import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { App } from 'firebase-admin/app';
import { headers } from 'next/headers';
import type { User } from '@/lib/types';


// This is a more robust in-memory pub/sub system with user-specific channels.
// NOT suitable for production with multiple server instances.
type Listener = (data: any) => void;
const listeners: { [channel: string]: Listener[] } = {};

function subscribe(channel: string, listener: Listener): () => void {
  if (!listeners[channel]) {
    listeners[channel] = [];
  }
  listeners[channel].push(listener);
  return () => {
    if (listeners[channel]) {
      listeners[channel] = listeners[channel].filter(l => l !== listener);
    }
  };
}

function publish(channel: string, data: any): void {
  if (listeners[channel]) {
    listeners[channel].forEach(listener => listener(data));
  }
}

// This POST endpoint is called by n8n.
export async function POST(request: Request) {
  let db: FirebaseFirestore.Firestore;
  try {
    const adminApp = initializeAdminApp();
    db = getFirestore(adminApp);
  } catch (e: any) {
     console.error("Failed to initialize Firebase Admin in webhook.", e);
     return new Response(JSON.stringify({ success: false, message: "Internal Server Error", error: `Firebase initialization failed: ${e.message}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const signature = headers().get('x-zapflow-signature');
    const secret = process.env.ZAPFLOW_WEBHOOK_SECRET;

    if (!secret || signature !== secret) {
        console.warn("Webhook validation failed. Invalid signature.");
        return new Response(JSON.stringify({ success: false, message: "Invalid signature" }), { status: 403 });
    }

    const payload = await request.json();
    console.log("Webhook payload received:", JSON.stringify(payload, null, 2));

    const instanceName = payload.instance;
    const messageData = payload.data;

    if (!instanceName) {
      console.warn("Webhook ignored: instanceName missing.");
      return new Response(JSON.stringify({ success: false, message: "Instance name missing" }), { status: 400 });
    }
     if (!messageData || !messageData.key || !messageData.key.remoteJid || !messageData.message) {
      console.log("Webhook ignored: Not a message upsert event or essential data missing.");
      return new Response(JSON.stringify({ success: true, message: "Webhook ignored, not a message event" }), { status: 200 });
    }
    
    // --- Use a more efficient collectionGroup query to find the user ---
    const instancesQuery = db.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName).limit(1);
    const instancesSnapshot = await instancesQuery.get();
    
    if (instancesSnapshot.empty) {
        console.warn(`No user found for instance: ${instanceName}`);
        return new Response(JSON.stringify({ success: false, message: "Instance not associated with any user" }), { status: 404 });
    }
    
    const instanceDoc = instancesSnapshot.docs[0];
    const targetUserId = instanceDoc.data().userId;
    
    if (!targetUserId) {
        console.warn(`User ID is missing in instance document: ${instanceDoc.id}`);
        return new Response(JSON.stringify({ success: false, message: "User ID not found in instance configuration" }), { status: 500 });
    }
    
    const userDoc = await db.collection('users').doc(targetUserId).get();
    if (!userDoc.exists) {
        console.warn(`User document not found for userId: ${targetUserId}`);
        return new Response(JSON.stringify({ success: false, message: "User profile not found" }), { status: 404 });
    }
    const owner = userDoc.data() as User;
    // --- End of new logic ---

    // --- Start Firestore Transaction ---
    const sender = messageData.key.remoteJid.split('@')[0];
    const conversationRef = db.collection('users').doc(targetUserId).collection('conversations').doc(sender);
    const messageId = messageData.key.id;
    const messagesRef = conversationRef.collection('messages').doc(messageId);

    const conversationDoc = await conversationRef.get();
    
    const text = messageData.message.conversation || messageData.message.extendedTextMessage?.text || '[Mensagem não suportada]';
    const pushName = messageData.pushName || `Contato (${sender})`;
    const messageTimestamp = Timestamp.fromMillis(messageData.messageTimestamp * 1000);

    const batch = db.batch();

    if (!conversationDoc.exists) {
        // Create new conversation
        batch.set(conversationRef, {
            contact: {
                id: sender,
                phone: sender,
                name: pushName,
                avatarUrl: `https://picsum.photos/seed/${sender}/40/40`,
            },
            owner: owner,
            stage: 'Novo',
            tags: [],
            origin: 'WhatsApp',
            lastContactISO: new Date(messageTimestamp.toMillis()).toISOString(),
            slaStatus: 'amarelo',
            unreadCount: 1,
            status: 'novo',
            lastMessage: text,
        });
    } else {
        // Update existing conversation
        batch.update(conversationRef, {
            lastContactISO: new Date(messageTimestamp.toMillis()).toISOString(),
            unreadCount: FieldValue.increment(1),
            status: 'aguardando',
            slaStatus: 'amarelo',
            lastMessage: text,
            'contact.name': pushName // Update name if it changed
        });
    }

    // Add new message
    batch.set(messagesRef, {
        direction: "in",
        text: text,
        pushName: pushName,
        timestamp: messageTimestamp,
        raw: payload
    });
    
    await batch.commit();
    // --- End Firestore Transaction ---
    
    console.log(`Message processed for user ${targetUserId} in conversation ${sender}`);
    publish(targetUserId, { ...messageData, conversationId: sender }); // Publish for real-time update

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error("Error in webhook POST:", error);
    return new Response(JSON.stringify({ success: false, message: "Internal Server Error", error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// This GET endpoint is called by the client to listen for messages.
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return new Response('User ID is required', { status: 400 });
    }

    const stream = new ReadableStream({
        start(controller) {
            const handleNewMessage = (data: any) => {
                controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
            };

            const unsubscribe = subscribe(userId, handleNewMessage);
            
            console.log(`Client connected to SSE stream for user: ${userId}`);

            request.signal.addEventListener("abort", () => {
                unsubscribe();
                controller.close();
                console.log(`Client disconnected from SSE stream for user: ${userId}`);
            });
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        },
    });
}
