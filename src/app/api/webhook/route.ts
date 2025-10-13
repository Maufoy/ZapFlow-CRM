'use server';

// A very simple in-memory pub/sub system to forward messages.
// This is NOT suitable for production with multiple server instances,
// but works for this single-instance demo environment.
type Listener = (data: any) => void;
let listeners: Listener[] = [];

function subscribe(listener: Listener): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}

function publish(data: any): void {
  listeners.forEach(listener => listener(data));
}


// This POST endpoint is called by n8n.
export async function POST(request: Request) {
  try {
    const data = await request.json();
    console.log("Webhook received data:", data);

    // Publish the received data to any listening GET requests.
    publish(data);

    return new Response(JSON.stringify({ success: true, message: "Data forwarded to client" }), {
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

// This GET endpoint is called by the client (Inbox page) to listen for messages.
export async function GET(request: Request) {
    const stream = new ReadableStream({
        start(controller) {
            const handleNewMessage = (data: any) => {
                // SSE format: data: {JSON_string}\n\n
                controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
            };

            // Subscribe to new messages
            const unsubscribe = subscribe(handleNewMessage);
            
            // Log when a client connects
            console.log("Client connected to SSE stream.");

            // When the client disconnects, stop listening.
            request.signal.addEventListener("abort", () => {
                unsubscribe();
                controller.close();
                console.log("Client disconnected from SSE stream.");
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
