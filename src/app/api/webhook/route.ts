import { NextResponse } from 'next/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeServerApp } from '@/firebase/server-init';
import type { Conversation, User, Contact, Message } from '@/lib/types';
import { users as mockUsers } from '@/lib/mock-data'; // Renomeado para evitar conflito de nome
import { z } from 'zod';

const IncomingMessageDataSchema = z.object({
  sender: z.string().describe("Número de telefone do remetente (ex: 5596912345678@s.whatsapp.net)"),
  text: z.string().describe("O conteúdo da mensagem de texto."),
  ownerId: z.string().describe("O ID do usuário dono da instância no ZapFlow (ex: celmcp)."),
});

export async function POST(request: Request) {
  try {
    const { db } = await initializeServerApp();
    const body = await request.json();
    const data = IncomingMessageDataSchema.parse(body);
    
    const phone = data.sender.split('@')[0];
    
    // CORREÇÃO: Encontrar o usuário com base no ownerId recebido do n8n.
    // No futuro, isso seria uma busca no banco de dados, mas por agora, usamos o mock-data.
    const assignedOwner = mockUsers.find(u => u.id === data.ownerId || u.name.toLowerCase() === data.ownerId.toLowerCase());

    if (!assignedOwner) {
        console.error(`Nenhum usuário dono encontrado para o ownerId: "${data.ownerId}".`);
        return NextResponse.json({ success: false, message: `Nenhum usuário dono encontrado para o ownerId: "${data.ownerId}". Verifique o valor enviado pelo n8n.` }, { status: 400 });
    }
    
    // O ID do documento do usuário no Firestore. Em um app real, o ownerId já seria o UID.
    // Para este caso, vamos assumir que o 'id' do mock é o UID.
    const ownerUid = assignedOwner.id; 

    let conversationId: string;

    const conversationsRef = db.collection(`users/${ownerUid}/conversations`);
    const q = conversationsRef.where("contact.phone", "==", phone);
    const querySnapshot = await q.get();

    if (querySnapshot.empty) {
      console.log(`Nenhuma conversa encontrada para ${phone}. Criando uma nova.`);
      
      const newContact: Contact = {
          id: `contact-${Date.now()}`,
          name: `Novo Contato (${phone})`,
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
        slaStatus: 'amarelo',
        unreadCount: 1,
        status: 'novo',
      };

      const docRef = await conversationsRef.add(newConversationData);
      conversationId = docRef.id;
      console.log(`Nova conversa criada com ID: ${conversationId}`);

    } else {
      const conversationDocSnapshot = querySnapshot.docs[0];
      conversationId = conversationDocSnapshot.id;
      console.log(`Conversa existente encontrada com ID: ${conversationId}`);

      const conversationRef = db.doc(`users/${ownerUid}/conversations/${conversationId}`);
      await db.runTransaction(async (transaction) => {
          const freshDoc = await transaction.get(conversationRef);
          if (!freshDoc.exists) {
              throw "Documento de conversa não existe!";
          }
          const newUnreadCount = (freshDoc.data()?.unreadCount || 0) + 1;
          transaction.update(conversationRef, { 
              unreadCount: newUnreadCount,
              lastContactISO: new Date().toISOString(),
              status: 'aguardando',
              slaStatus: 'amarelo'
          });
      });
    }

    const messagesRef = db.collection(`users/${ownerUid}/conversations/${conversationId}/messages`);
    const newMessage: Omit<Message, 'id'> = {
      type: 'in',
      text: data.text,
      timeISO: new Date().toISOString(),
      status: 'delivered'
    };
    const messageDocRef = await messagesRef.add(newMessage);
    console.log(`Nova mensagem adicionada com ID: ${messageDocRef.id}`);

    return NextResponse.json({
      success: true,
      message: 'Mensagem processada com sucesso.',
      conversationId: conversationId,
      messageId: messageDocRef.id,
    });

  } catch (error: any) {
    console.error('Erro no webhook:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: "Dados de entrada inválidos.", details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ success: false, message: `Erro interno do servidor: ${error.message}` }, { status: 500 });
  }
}
