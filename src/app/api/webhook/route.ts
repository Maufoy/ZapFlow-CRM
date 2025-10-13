import { NextResponse } from 'next/server';
import { getFirestore, collection, query, where, getDocs, addDoc, serverTimestamp, runTransaction, doc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { Conversation, User, Contact, Message } from '@/lib/types';
import { users } from '@/lib/mock-data'; // Usando mock por enquanto para donos.
import { z } from 'zod';

// Schema para validar os dados de entrada
const IncomingMessageDataSchema = z.object({
  sender: z.string().describe("Número de telefone do remetente (ex: 5596912345678@s.whatsapp.net)"),
  text: z.string().describe("O conteúdo da mensagem de texto."),
  ownerId: z.string().describe("O ID do usuário dono da instância no ZapFlow (ex: celmcp)."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = IncomingMessageDataSchema.parse(body);
    
    const { firestore } = initializeFirebase();
    const phone = data.sender.split('@')[0];
    
    // ATENÇÃO: A lógica do dono está simplificada.
    // Em um app real, o ownerId vindo do n8n seria usado para buscar o usuário correto no Firestore.
    // Por enquanto, atribuímos ao primeiro usuário da lista de mock.
    const assignedOwner = users.find(u => u.role === 'admin'); // Ex: Atribuir a um admin
    if (!assignedOwner) {
        console.error("Nenhum usuário dono (admin) encontrado nos dados mock.");
        return NextResponse.json({ success: false, message: "Nenhum usuário dono (admin) encontrado para atribuir a conversa." }, { status: 500 });
    }
    // O UID do usuário no Firebase Auth. No nosso caso de dev, estamos usando um fixo para o admin "Carlos".
    const ownerUid = "03953454-7265-41a4-9e7f-689e3599d14b"; 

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
      console.log(`Conversa existente encontrada com ID: ${conversationId}`);

      // Atualiza o contador de não lidas e o status em uma transação
      const conversationRef = doc(firestore, `users/${ownerUid}/conversations`, conversationId);
      await runTransaction(firestore, async (transaction) => {
          const freshDoc = await transaction.get(conversationRef);
          if (!freshDoc.exists()) {
              throw "Documento de conversa não existe!";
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
