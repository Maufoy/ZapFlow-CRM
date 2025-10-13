'use server';
/**
 * @fileOverview Fluxo para processar mensagens de entrada do WhatsApp via n8n.
 *
 * - processIncomingMessage: Recebe uma mensagem, encontra/cria a conversa e a salva no Firestore.
 * Este fluxo é projetado para ser chamado por um webhook do n8n que, por sua vez, é acionado pela API Evolution.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getFirestore, collection, query, where, getDocs, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { Conversation, User, Contact } from '@/lib/types';
import { users } from '@/lib/mock-data'; // Usando mock por enquanto para donos.

// Schema para os dados da mensagem que esperamos receber do n8n
const IncomingMessageDataSchema = z.object({
  sender: z.string().describe("Número de telefone do remetente (ex: 5596912345678@s.whatsapp.net)"),
  text: z.string().describe("O conteúdo da mensagem de texto."),
  ownerId: z.string().describe("O ID do usuário dono da instância no ZapFlow (ex: celmcp)."),
});
export type IncomingMessageData = z.infer<typeof IncomingMessageDataSchema>;

const OutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  conversationId: z.string().optional(),
  messageId: z.string().optional(),
});
export type ProcessIncomingMessageOutput = z.infer<typeof OutputSchema>;


/**
 * Função de wrapper que o Next.js pode chamar.
 */
export async function processIncomingMessage(input: IncomingMessageData): Promise<ProcessIncomingMessageOutput> {
  return await incomingMessageFlow(input);
}


const incomingMessageFlow = ai.defineFlow(
  {
    name: 'incomingMessageFlow',
    inputSchema: IncomingMessageDataSchema,
    outputSchema: OutputSchema,
  },
  async (data) => {
    const { firestore } = initializeFirebase();
    const phone = data.sender.split('@')[0];
    
    // Simplesmente pegue o primeiro usuário como dono. Em uma app real, isso seria mais complexo.
    const assignedOwner = users[0];
    if (!assignedOwner) {
        return { success: false, message: "Nenhum usuário dono encontrado." };
    }
    const ownerUid = "03953454-7265-41a4-9e7f-689e3599d14b"; // UID Fixo para o ambiente de dev

    try {
      const conversationsRef = collection(firestore, `users/${ownerUid}/conversations`);
      const q = query(conversationsRef, where("contact.phone", "==", phone));
      const querySnapshot = await getDocs(q);

      let conversationId: string;
      let conversationDoc: Conversation;

      if (querySnapshot.empty) {
        // Conversa não existe, criar uma nova
        console.log(`Nenhuma conversa encontrada para ${phone}. Criando uma nova.`);
        
        const newContact: Contact = {
            id: `contact-${Date.now()}`,
            name: `Novo Contato (${phone})`, // Nome temporário
            phone: phone,
            avatarUrl: `https://picsum.photos/seed/${phone}/40/40`,
        };

        const newConversationData = {
          contact: newContact,
          owner: assignedOwner,
          stage: 'Novo Lead',
          tags: [],
          origin: 'WhatsApp',
          lastContactISO: new Date().toISOString(),
          slaStatus: 'amarelo',
          unreadCount: 1,
          status: 'novo',
        };

        const docRef = await addDoc(conversationsRef, newConversationData);
        conversationId = docRef.id;
        console.log(`Nova conversa criada com ID: ${conversationId}`);

      } else {
        // Conversa existe, usar a existente
        const conversationDocSnapshot = querySnapshot.docs[0];
        conversationId = conversationDocSnapshot.id;
        conversationDoc = conversationDocSnapshot.data() as Conversation;
        console.log(`Conversa existente encontrada com ID: ${conversationId}`);

        // Atualiza o contador de não lidas e o status
        const newUnreadCount = (conversationDoc.unreadCount || 0) + 1;
        await updateDoc(doc(firestore, `users/${ownerUid}/conversations`, conversationId), {
            unreadCount: newUnreadCount,
            lastContactISO: new Date().toISOString(),
            status: 'aguardando',
            slaStatus: 'amarelo'
        });
      }

      // Adicionar a nova mensagem à subcoleção 'messages'
      const messagesRef = collection(firestore, `users/${ownerUid}/conversations/${conversationId}/messages`);
      const newMessage = {
        type: 'in',
        text: data.text,
        timeISO: new Date().toISOString(),
        status: 'delivered'
      };
      const messageDocRef = await addDoc(messagesRef, newMessage);
      console.log(`Nova mensagem adicionada com ID: ${messageDocRef.id}`);

      return {
        success: true,
        message: 'Mensagem processada com sucesso.',
        conversationId: conversationId,
        messageId: messageDocRef.id,
      };

    } catch (error: any) {
      console.error('Erro ao processar mensagem recebida:', error);
      return {
        success: false,
        message: `Falha ao salvar no Firestore: ${error.message}`,
      };
    }
  }
);
