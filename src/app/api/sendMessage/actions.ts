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

export async function sendMessage(payload: SendMessagePayload): Promise<{ success: boolean; error?: string }> {
    const { instanceName, number, text } = payload;
    
    try {
        const adminApp = initializeAdminApp();
        const db = getFirestore(adminApp);

        const instancesQuery = db.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName).limit(1);
        const querySnapshot = await instancesQuery.get();

        if (querySnapshot.empty) {
            return { success: false, error: "Instance not associated with any user" };
        }
        const instanceDoc = querySnapshot.docs[0];
        const userId = instanceDoc.ref.parent.parent?.id;

        if (!userId) {
             return { success: false, error: "Could not determine user for the instance." };
        }
        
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
        
        revalidatePath(`/inbox`);
        revalidatePath(`/leads`);
        revalidatePath(`/pipeline`);
        
        return { success: true };

    } catch (error: any) {
        console.error("Error in sendMessage server action:", error);
        return { success: false, error: error.message || "An unknown error occurred." };
    }
}
