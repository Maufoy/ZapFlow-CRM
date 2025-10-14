'use server';
import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
import type { App } from 'firebase-admin/app';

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

// Initialize Firebase Admin outside the request handlers to ensure it's a singleton.
let adminApp: App;
let db: FirebaseFirestore.Firestore;
try {
  adminApp = initializeAdminApp();
  db = getFirestore(adminApp);
} catch (e) {
  console.error("Failed to initialize Firebase Admin during server startup.", e);
  // The server will not be able to process Firestore requests.
}

// This POST endpoint is called by n8n.
export async function POST(request: Request) {
  try {
    const webhookData = await request.json();
    console.log("Webhook data received on server:", webhookData);
    
    // Ensure the database is available. If not, initialization failed on startup.
    if (!db) {
       console.error("Firestore Admin DB not initialized. Cannot process webhook.");
       return new Response(JSON.stringify({ success: false, message: "Server not ready, Firestore connection failed." }), { status: 503 });
    }

    // Correctly parse the incoming data from n8n.
    // n8n wraps the original body in a 'body' property.
    const body = webhookData.body || webhookData;

    // The instance name (e.g., "celmcp") is used to find the owner. It comes as `instance`.
    const instanceName = body.instance;

    if (!instanceName) {
      console.warn("Webhook ignored: instanceName (body.instance) missing.", body);
      return new Response(JSON.stringify({ success: false, message: "Instance name missing" }), { status: 400 });
    }
    
    // Query to find which user owns this instance.
    const instancesQuery = db.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName);
    const querySnapshot = await instancesQuery.get();

    if (querySnapshot.empty) {
      console.warn(`No user found for instance: ${instanceName}`);
      return new Response(JSON.stringify({ success: false, message: "Instance not associated with any user" }), { status: 404 });
    }

    // Assume instance names are unique across the system.
    const instanceDoc = querySnapshot.docs[0];
    const targetUserId = instanceDoc.data().userId;

    if (!targetUserId) {
        console.warn(`User ID is missing in instance document: ${instanceDoc.id}`);
        return new Response(JSON.stringify({ success: false, message: "User ID missing in instance config" }), { status: 500 });
    }

    // Publish the message ONLY to the target user's channel.
    // We forward the `body.data` which contains the actual message payload.
    console.log(`Forwarding message to user channel: ${targetUserId}`);
    publish(targetUserId, body.data);

    return new Response(JSON.stringify({ success: true, message: "Data forwarded to specific user" }), {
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
// It now accepts a `userId` to subscribe to a specific channel.
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return new Response('User ID is required', { status: 400 });
    }

    const stream = new ReadableStream({
        start(controller) {
            const handleNewMessage = (data: any) => {
                // SSE format: data: {JSON_string}\n\n
                controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
            };

            // Subscribe to the user-specific channel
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
