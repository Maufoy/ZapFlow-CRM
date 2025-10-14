'use server';
import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';

// Sistema de pub/sub em memória mais robusto, com canais por utilizador.
// NÃO é adequado para produção com múltiplas instâncias de servidor.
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

// Inicializa o Firebase Admin para consultas no servidor.
let db: FirebaseFirestore.Firestore;
// The promise is stored to ensure we don't try to re-initialize while it's in progress.
let adminAppPromise: Promise<any> | null = null;

async function getDb() {
    if (db) {
        return db;
    }
    if (!adminAppPromise) {
        adminAppPromise = initializeAdminApp();
    }
    const app = await adminAppPromise;
    db = getFirestore(app);
    return db;
}


// Este endpoint POST é chamado pelo n8n.
export async function POST(request: Request) {
  try {
    const webhookData = await request.json();
    console.log("Webhook data received on server:", webhookData);

    const firestoreDb = await getDb();

    // O n8n pode enviar um array, pegamos o primeiro item.
    const body = (Array.isArray(webhookData) ? webhookData[0] : webhookData)?.body || webhookData;

    // A instância (ex: "celmcp") é usada para encontrar o dono.
    const instanceName = body.ownerId || body.instance || body.data?.owner;

    if (!instanceName) {
      console.warn("Webhook ignored: instanceName (ownerId) missing.", body);
      return new Response(JSON.stringify({ success: false, message: "Instance name missing" }), { status: 400 });
    }
    
    if (!firestoreDb) {
       console.error("Firestore Admin DB not initialized yet.");
       return new Response(JSON.stringify({ success: false, message: "Server not ready" }), { status: 503 });
    }

    // Consulta para encontrar qual utilizador é o dono desta instância.
    const instancesQuery = firestoreDb.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName);
    const querySnapshot = await instancesQuery.get();

    if (querySnapshot.empty) {
      console.warn(`No user found for instance: ${instanceName}`);
      return new Response(JSON.stringify({ success: false, message: "Instance not associated with any user" }), { status: 404 });
    }

    // Assume-se que o nome da instância é único em todo o sistema.
    const instanceDoc = querySnapshot.docs[0];
    const targetUserId = instanceDoc.data().userId;

    if (!targetUserId) {
        console.warn(`User ID is missing in instance document: ${instanceDoc.id}`);
        return new Response(JSON.stringify({ success: false, message: "User ID missing in instance config" }), { status: 500 });
    }

    // Publica a mensagem APENAS para o canal do utilizador-alvo.
    console.log(`Forwarding message to user channel: ${targetUserId}`);
    publish(targetUserId, body);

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

// Este endpoint GET é chamado pelo cliente para ouvir as mensagens.
// Agora aceita um `userId` para se subscrever a um canal específico.
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return new Response('User ID is required', { status: 400 });
    }

    const stream = new ReadableStream({
        start(controller) {
            const handleNewMessage = (data: any) => {
                // Formato SSE: data: {JSON_string}\n\n
                controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
            };

            // Subscreve ao canal específico do utilizador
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
