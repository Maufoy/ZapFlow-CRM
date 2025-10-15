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
    
    // In a real app, you would get the authenticated user's ID here.
    // For this example, we'll hardcode it, but you should replace this.
    // const userId = (await getAuth().verifyIdToken(authToken)).uid;
    const auth = getAuth(initializeAdminApp());
    // This is a placeholder for getting the current user. In a real scenario,
    // you would get this from the session or a similar mechanism.
    // For now, we query the instance to find the user.
     const db = getFirestore(initializeAdminApp());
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

    try {
        const n8nResponse = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                // Assuming n8n workflow expects a secret API key
                // 'x-api-key': process.env.N8N_API_KEY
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
