'use server';
/**
 * @fileOverview Fluxos para interagir com a Evolution API e processar webhooks.
 *
 * - getWhatsappConnectionQrCode: Orquestra a obtenção do QR code.
 * - getWhatsappInstanceStatus: Busca o status de uma instância.
 * - sendWhatsappMessage: Envia uma mensagem de texto.
 * - processWebhook: Processa webhooks de mensagens recebidas do n8n.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { User } from '@/lib/types';


// --- ESQUEMAS DE ENTRADA E SAÍDA ---

const InstanceInputSchema = z.object({
  instanceName: z.string(),
});

const GetWhatsappQrOutputSchema = z.object({
  instance: z.object({
      instanceName: z.string(),
      instanceId: z.string().optional(),
      owner: z.string().optional(),
      status: z.string().optional(),
      state: z.string().optional(),
    }).optional(),
  hash: z.string().optional(),
  qrcode: z.object({
      base64: z.string(),
      pairingCode: z.string().nullable().optional(),
    }).optional(),
  error: z.string().optional(),
  errorMessage: z.string().optional(),
});

export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

const GetWhatsappStatusOutputSchema = z.object({
  instance: z.object({
    instanceName: z.string(),
    state: z.string(),
  }).optional(),
  error: z.string().optional(),
});
export type GetWhatsappStatusOutput = z.infer<typeof GetWhatsappStatusOutputSchema>;

const SendMessageInputSchema = z.object({
  instanceName: z.string(),
  number: z.string(),
  text: z.string(),
});

const SendMessageOutputSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});


// --- FLUXO PARA PROCESSAR WEBHOOK DE MENSAGEM RECEBIDA ---
const WebhookInputSchema = z.any(); // Aceita qualquer payload JSON do n8n

const processWebhookFlow = ai.defineFlow(
  {
    name: 'processWebhookFlow',
    inputSchema: WebhookInputSchema,
    outputSchema: z.object({ success: z.boolean(), message: z.string() }),
  },
  async (payload) => {
    console.log("Webhook payload received by Genkit flow:", JSON.stringify(payload, null, 2));

    const instanceName = payload.instance;
    const messageData = payload.data;
    
    if (!instanceName || !messageData || !messageData.key || !messageData.key.remoteJid || !messageData.message) {
      console.log("Webhook ignored: Not a message upsert event or essential data missing.");
      return { success: true, message: "Webhook ignored, not a message event" };
    }

    try {
      const adminApp = initializeAdminApp();
      const db = getFirestore(adminApp);

      const instancesQuery = db.collectionGroup('whatsappInstances').where('instanceName', '==', instanceName).limit(1);
      const instancesSnapshot = await instancesQuery.get();

      if (instancesSnapshot.empty) {
        console.warn(`No user found for instance: ${instanceName}`);
        return { success: false, message: "Instance not associated with any user" };
      }

      const instanceDoc = instancesSnapshot.docs[0];
      const targetUserId = instanceDoc.data().userId;

      if (!targetUserId) {
        return { success: false, message: "User ID not found in instance configuration" };
      }

      const userDoc = await db.collection('users').doc(targetUserId).get();
      if (!userDoc.exists) {
        return { success: false, message: "User profile not found" };
      }
      const owner = userDoc.data() as User;
      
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
        batch.set(conversationRef, {
          contact: { id: sender, phone: sender, name: pushName, avatarUrl: `https://picsum.photos/seed/${sender}/40/40` },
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
        batch.update(conversationRef, {
          lastContactISO: new Date(messageTimestamp.toMillis()).toISOString(),
          unreadCount: FieldValue.increment(1),
          status: 'aguardando',
          slaStatus: 'amarelo',
          lastMessage: text,
          'contact.name': pushName
        });
      }

      batch.set(messagesRef, {
        direction: "in",
        text: text,
        pushName: pushName,
        timestamp: messageTimestamp,
        raw: payload
      });
      
      await batch.commit();

      console.log(`Message processed successfully for user ${targetUserId} in conversation ${sender}`);
      return { success: true, message: "Message processed successfully" };

    } catch (error: any) {
      console.error("Error processing webhook in Genkit flow:", error);
      return { success: false, message: `Internal Server Error: ${error.message}` };
    }
  }
);


// --- FLUXOS EXISTENTES (GET STATUS, GET QR, SEND MESSAGE) ---
const getStatusFlow = ai.defineFlow(
  {
    name: 'getWhatsappStatusFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappStatusOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_STATUS_WEBHOOK_URL;
    if (!webhookUrl) {
        console.warn('Polling de status desativado: N8N_GET_STATUS_WEBHOOK_URL não definida.');
        return { error: 'URL de status não configurada.' };
    }
    try {
        const response = await fetch(`${webhookUrl}?instanceName=${instanceName}`, { method: 'GET', cache: 'no-cache' });
        if (!response.ok) {
            const errorText = await response.text();
            return { error: `O workflow de Status do n8n respondeu com um erro: ${errorText}` };
        }
        return await response.json();
    } catch (error: any) {
      return { error: `Falha na conexão com o webhook de Status do n8n. Detalhe: ${error.message}` };
    }
  }
);

const getQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_QR_WEBHOOK_URL;
    if (!webhookUrl) {
      const errorMessage = `A variável de ambiente N8N_GET_QR_WEBHOOK_URL não foi definida.`;
      console.error(errorMessage);
      return { error: errorMessage };
    }
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceName }),
        cache: 'no-cache',
      });
      const responseText = await response.text();
      if (!responseText) {
        return await getStatusFlow({ instanceName });
      }
      const jsonResponse = JSON.parse(responseText);
      const responseData = Array.isArray(jsonResponse) ? jsonResponse[0] : jsonResponse;
      if (responseData?.qrcode?.base64) {
        return responseData;
      }
      return await getStatusFlow({ instanceName });
    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
      return await getStatusFlow({ instanceName });
    }
  }
);

const sendMessageFlow = ai.defineFlow(
  {
    name: 'sendWhatsappMessageFlow',
    inputSchema: SendMessageInputSchema,
    outputSchema: SendMessageOutputSchema,
  },
  async ({ instanceName, number, text }) => {
    const webhookUrl = process.env.N8N_SEND_MESSAGE_WEBHOOK_URL;
    if (!webhookUrl) {
      const errorMessage = 'A variável de ambiente N8N_SEND_MESSAGE_WEBHOOK_URL não está definida.';
      console.error(errorMessage);
      return { success: false, error: errorMessage };
    }
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceName, number, text }),
        cache: 'no-cache',
      });
      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `O workflow de envio do n8n respondeu com um erro: ${errorText}` };
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: `Falha na conexão com o webhook de envio do n8n: ${error.message}` };
    }
  }
);

// --- FUNÇÕES DE INVÓLUCRO QUE O FRONTEND CHAMARÁ ---
export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  return await getStatusFlow({ instanceName });
}

export async function sendWhatsappMessage(input: z.infer<typeof SendMessageInputSchema>): Promise<z.infer<typeof SendMessageOutputSchema>> {
  return await sendMessageFlow(input);
}

// Nova função para ser chamada pelo n8n
export async function processWebhook(payload: any): Promise<{ success: boolean, message: string }> {
    return await processWebhookFlow(payload);
}
