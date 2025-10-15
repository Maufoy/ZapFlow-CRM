'use server';

import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { initializeAdminApp } from "@/firebase/server-init";
import { revalidatePath } from "next/cache";

interface SendMessagePayload {
    instanceName: string;
    number: string;
    text: string;
}

export async function sendMessage(payload: SendMessagePayload) {
    const { instanceName, number, text } = payload;
    let db: FirebaseFirestore.Firestore;
    
    try {
        // Initialize admin and get firestore instance within the request handler
        const adminApp = initializeAdminApp();
        db = getFirestore(adminApp);
    } catch(e: any) {
        console.error("Failed to initialize Firebase Admin in sendMessage.", e);
        return { success: false, error: `Server initialization failed: ${e.message}` };
    }
    
    try {
        const instancesQuery = db.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName);
        const querySnapshot = await instancesQuery.get();

        if (querySnapshot.empty) {
            return { success: false, error: "Instance not associated with any user" };
        }
        const userId = querySnapshot.docs[0].data().userId;
        
        // 1. Call n8n webhook to send the message via Evolution API
        const webhookUrl = process.env.N8N_SEND_MESSAGE_WEBHOOK_URL;
        if (!webhookUrl) {
            return { success: false, error: "Send message webhook URL is not configured." };
        }
        
        const n8nResponse = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ instanceName, number, text }),
        });

        if (!n8nResponse.ok) {
            const errorText = await n8nResponse.text();
            throw new Error(`n8n workflow failed: ${errorText}`);
        }

        // 2. Persist the outgoing message to Firestore
        const conversationRef = db.collection('users').doc(userId).collection('conversations').doc(number);
        const messagesRef = conversationRef.collection('messages');

        const messageTimestamp = Timestamp.now();
        
        const batch = db.batch();

        batch.set(messagesRef.doc(), {
            direction: 'out',
            text: text,
            timestamp: messageTimestamp,
            status: 'sent',
        });
        
        batch.update(conversationRef, {
            lastContactISO: new Date(messageTimestamp.toMillis()).toISOString(),
            status: 'respondido',
            unreadCount: 0,
            lastMessage: text,
        });

        await batch.commit();

        // 3. Revalidate the path to show the new message on the client
        revalidatePath(`/inbox`);
        
        return { success: true };

    } catch (error: any) {
        console.error("Error in sendMessage server action:", error);
        return { success: false, error: error.message || "An unknown error occurred." };
    }
}
