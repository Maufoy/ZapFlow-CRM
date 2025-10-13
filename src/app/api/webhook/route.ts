'use server';

import { NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/server-init';

// Inicializa o app admin do Firebase
initializeAdminApp();
const db = getFirestore();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { ownerId, sender, text } = body;

    // Validação básica
    if (!ownerId || !sender || !text) {
      return NextResponse.json({ success: false, message: 'Parâmetros ownerId, sender, e text são obrigatórios.' }, { status: 400 });
    }

    const phone = sender.split('@')[0];

    // Encontra o usuário "dono" para obter o UID dele
    const usersRef = db.collection('users');
    const userQuerySnapshot = await usersRef.where('id', '==', ownerId).limit(1).get();

    if (userQuerySnapshot.empty) {
        // Tenta buscar pelo nome como fallback
        const userByNameSnapshot = await usersRef.where('name', '==', ownerId).limit(1).get();
        if (userByNameSnapshot.empty) {
            return NextResponse.json({ success: false, message: `Nenhum usuário dono encontrado para o ownerId: "${ownerId}".` }, { status: 400 });
        }
        // Se encontrou pelo nome, usa esse documento
        const ownerDoc = userByNameSnapshot.docs[0];
        const ownerUid = ownerDoc.id; // O ID do documento é o UID
        await processMessage(ownerUid, phone, text);
    } else {
        const ownerDoc = userQuerySnapshot.docs[0];
        const ownerUid = ownerDoc.id; // O ID do documento é o UID
        await processMessage(ownerUid, phone, text);
    }

    return NextResponse.json({ success: true, message: 'Mensagem recebida e processada.' });

  } catch (error: any) {
    console.error('Erro no webhook:', error);
    return NextResponse.json({ success: false, message: `Erro interno do servidor: ${error.message}` }, { status: 500 });
  }
}

async function processMessage(ownerUid: string, phone: string, text: string) {
    const conversationsRef = db.collection(`users/${ownerUid}/conversations`);
    const q = conversationsRef.where('contact.phone', '==', phone).limit(1);
    const querySnapshot = await q.get();

    let conversationId: string;

    if (querySnapshot.empty) {
      // Cria nova conversa e contato
      const ownerData = (await db.doc(`users/${ownerUid}`).get()).data();
      if (!ownerData) throw new Error(`Usuário com UID ${ownerUid} não encontrado.`);

      const newContact = {
        id: `contact-${Date.now()}`,
        name: `Novo Contato (${phone})`,
        phone: phone,
        avatarUrl: `https://picsum.photos/seed/${phone}/40/40`,
      };
      
      const newConversationData = {
        contact: newContact,
        owner: ownerData,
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

    } else {
      // Atualiza conversa existente
      const conversationDoc = querySnapshot.docs[0];
      conversationId = conversationDoc.id;
      await conversationDoc.ref.update({
        lastContactISO: new Date().toISOString(),
        unreadCount: db.FieldValue.increment(1),
        status: 'aguardando',
        slaStatus: 'amarelo',
      });
    }

    // Adiciona a mensagem na subcoleção
    const messagesRef = db.collection(`users/${ownerUid}/conversations/${conversationId}/messages`);
    await messagesRef.add({
      type: 'in',
      text: text,
      timeISO: new Date().toISOString(),
      status: 'delivered',
    });
}


export async function GET(request: Request) {
    return NextResponse.json({ message: "Este endpoint espera requisições POST para mensagens recebidas." }, { status: 200 });
}
