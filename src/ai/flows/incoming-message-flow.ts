'use server';
/**
 * @fileOverview Fluxo para processar mensagens de entrada do WhatsApp via n8n.
 *
 * - processIncomingMessage: Recebe uma mensagem, encontra/cria a conversa e a salva no Firestore.
 * Este fluxo é projetado para ser chamado por um webhook do n8n que, por sua vez, é acionado pela API Evolution.
 * O endpoint da API gerado por este fluxo é /api/ai/processIncomingMessage
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getFirestore, collection, query, where, getDocs, addDoc, serverTimestamp, updateDoc, doc, runTransaction } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { Conversation, User, Contact, Message } from '@/lib/types';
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
 * Define o fluxo Genkit que lida com as mensagens de entrada.
 * O plugin @genkit-ai/next irá expor isso como um endpoint de API em /api/ai/processIncomingMessage
 */
export const processIncomingMessage = ai.defineFlow(
  {
    name: 'processIncomingMessage', // Este nome define a rota da API
    inputSchema: IncomingMessageDataSchema,
    outputSchema: OutputSchema,
  },
  async (data) => {
    const { firestore } = initializeFirebase();
    const phone = data.sender.split('@')[0];
    
    // ATENÇÃO: A lógica do dono está simplificada.
    // Em um app real, o ownerId vindo do n8n seria usado para buscar o usuário correto no Firestore.
    // Por enquanto, atribuímos ao primeiro usuário da lista de mock.
    const assignedOwner = users.find(u => u.role === 'admin'); // Ex: Atribuir a um admin
    if (!assignedOwner) {
        console.error("Nenhum usuário dono (admin) encontrado nos dados mock.");
        return { success: false, message: "Nenhum usuário dono (admin) encontrado para atribuir a conversa." };
    }
    // O UID do usuário no Firebase Auth. No nosso caso de dev, estamos usando um fixo para o admin "Carlos".
    const ownerUid = "03953454-7265-41a4-9e7f-689e3599d14b"; 

    try {
      let conversationId: string;

      const conversationsRef = collection(firestore, `users/${ownerUid}/conversations`);
      const q = query(conversationsRef, where("contact.phone", "==", phone));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // --- CONVERSA NÃO EXISTE: CRIAR UMA NOVA ---
        console.log(`Nenhuma conversa encontrada para ${phone}. Criando uma nova.`);
        
        const newContact: Contact = {
            id: `contact-${Date.now()}`, // ID temporário
            name: `Novo Contato (${phone})`, // Nome temporário
            phone: phone,
            avatarUrl: `https://picsum.photos/seed/${phone}/40/40`,
        };

        const newConversationData: Omit<Conversation, 'id' | 'messages'> = {
          contact: newContact,
          owner: assignedOwner,
          stage: 'Novo Lead',
          tags: [],
          origin: 'WhatsApp',
          lastContactISO: new Date().toISOString(),
          slaStatus: 'amarelo', // Amarelo pois requer atenção
          unreadCount: 1,
          status: 'novo',
        };

        const docRef = await addDoc(conversationsRef, newConversationData);
        conversationId = docRef.id;
        console.log(`Nova conversa criada com ID: ${conversationId}`);

      } else {
        // --- CONVERSA EXISTE: ATUALIZAR ---
        const conversationDocSnapshot = querySnapshot.docs[0];
        conversationId = conversationDocSnapshot.id;
        const conversationDoc = conversationDocSnapshot.data() as Conversation;
        console.log(`Conversa existente encontrada com ID: ${conversationId}`);

        // Atualiza o contador de não lidas e o status em uma transação
        const conversationRef = doc(firestore, `users/${ownerUid}/conversations`, conversationId);
        await runTransaction(firestore, async (transaction) => {
            const freshDoc = await transaction.get(conversationRef);
            if (!freshDoc.exists()) {
                throw "Document does not exist!";
            }
            const newUnreadCount = (freshDoc.data().unreadCount || 0) + 1;
            transaction.update(conversationRef, { 
                unreadCount: newUnreadCount,
                lastContactISO: new Date().toISOString(),
                status: 'aguardando', // Status muda para 'aguardando resposta'
                slaStatus: 'amarelo'
            });
        });
      }

      // --- ADICIONAR A MENSAGEM ---
      const messagesRef = collection(firestore, `users/${ownerUid}/conversations/${conversationId}/messages`);
      const newMessage: Omit<Message, 'id'> = {
        type: 'in', // 'in' pois é uma mensagem de entrada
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
