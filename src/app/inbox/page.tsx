'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { collection, doc, query, orderBy, getDocs, addDoc, updateDoc, increment, where } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import type { Conversation, Message, Contact, User } from '@/lib/types';
import { cn } from '@/lib/utils';
import LeadDrawer from '@/components/app/lead-drawer';
import { leads as mockLeads, users as mockUsers } from '@/lib/mock-data'; // Importa mockUsers
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

function InboxSkeleton() {
  return (
    <div className="h-[calc(100vh-theme(spacing.24))] md:h-[calc(100vh-theme(spacing.28))] flex -m-4 md:-m-6 lg:-m-8">
      <div className="w-full md:w-1/3 lg:w-1/4 border-r border-border flex flex-col p-4 gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-7 w-20" />
        <div className="mt-2 space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden md:flex w-2/3 lg:w-3/4 flex-col items-center justify-center">
        <Skeleton className="h-24 w-24 rounded-full" />
        <Skeleton className="h-6 w-48 mt-4" />
      </div>
    </div>
  );
}

export default function InboxPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const conversationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`), orderBy('lastContactISO', 'desc'));
  }, [firestore, user]);

  const { data: conversations, isLoading: isConversationsLoading, error: conversationsError } = useCollection<Conversation>(conversationsQuery);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  useEffect(() => {
    if (conversations && conversations.length > 0 && !selectedConversation) {
      setSelectedConversation(conversations[0]);
    }
     if (conversations && selectedConversation) {
      const updatedSelected = conversations.find(c => c.id === selectedConversation.id) || null;
      setSelectedConversation(updatedSelected);
    }
  }, [conversations, selectedConversation]);

  // Lógica para lidar com mensagens recebidas via webhook
  const handleIncomingMessage = useCallback(async (data: any) => {
    if (!user || !firestore) return;

    try {
      const { sender, text, ownerId } = data;
      const phone = sender.split('@')[0];

      // Garante que a mensagem é para o usuário logado
      if (ownerId !== user.uid && mockUsers.find(u => u.id === ownerId)?.email !== user.email) {
          console.log(`Mensagem para ${ownerId} ignorada, usuário logado é ${user.uid}.`);
          return;
      }

      const conversationsRef = collection(firestore, `users/${user.uid}/conversations`);
      const q = query(conversationsRef, where('contact.phone', '==', phone));
      const querySnapshot = await getDocs(q);

      let conversationId: string;
      let isNew = false;
      
      const ownerUser = mockUsers.find(u => u.id === ownerId || (u.email && u.email.split('@')[0] === ownerId));
      if (!ownerUser) {
        console.error(`Dono da instância com id/email ${ownerId} não encontrado nos dados mock.`);
        return;
      }


      if (querySnapshot.empty) {
        isNew = true;
        const newContact: Contact = {
          id: `contact-${Date.now()}`,
          name: `Novo Contato (${phone})`,
          phone: phone,
          avatarUrl: `https://picsum.photos/seed/${phone}/40/40`,
        };
        
        const newConversationData: Omit<Conversation, 'id'> = {
          contact: newContact,
          owner: ownerUser as User,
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
      } else {
        const conversationDoc = querySnapshot.docs[0];
        conversationId = conversationDoc.id;
        await updateDoc(doc(firestore, `users/${user.uid}/conversations`, conversationId), {
          lastContactISO: new Date().toISOString(),
          unreadCount: increment(1),
          status: 'aguardando',
          slaStatus: 'amarelo',
        });
      }

      const messagesRef = collection(firestore, `users/${user.uid}/conversations/${conversationId}/messages`);
      await addDoc(messagesRef, {
        type: 'in',
        text: text,
        timeISO: new Date().toISOString(),
        status: 'delivered',
      });

      toast({
        title: isNew ? "Nova Conversa Recebida!" : "Nova Mensagem Recebida!",
        description: `De: ${phone}`,
      });

    } catch (e: any) {
      console.error("Erro ao processar mensagem recebida:", e);
      toast({ variant: 'destructive', title: "Erro no Cliente", description: `Não foi possível processar a mensagem: ${e.message}` });
    }
  }, [user, firestore, toast]);
      
  // Simulação de recebimento de webhook para teste
  useEffect(() => {
      const testWebhook = (e: KeyboardEvent) => {
        if (e.key === 't' && e.ctrlKey && user) {
          console.log("Simulando recebimento de mensagem no cliente...");
          handleIncomingMessage({
            sender: `551198888${Math.floor(Math.random() * 10000)}@s.whatsapp.net`,
            text: "Olá, esta é uma mensagem de teste simulada no cliente!",
            ownerId: mockUsers.find(u => u.email === user.email)?.id || user.uid, // Simula para o usuário atual
          });
        }
      }
      window.addEventListener('keydown', testWebhook);

      return () => {
          window.removeEventListener('keydown', testWebhook);
      }

  }, [user, handleIncomingMessage]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    // Marcar como lida ao selecionar
    if (conversation.unreadCount > 0 && firestore && user) {
        const convRef = doc(firestore, `users/${user.uid}/conversations/${conversation.id}`);
        updateDoc(convRef, { unreadCount: 0, status: 'respondido' }).catch(console.error);
    }
  };

  const selectedLead = mockLeads.find(lead => lead.phone === selectedConversation?.contact.phone);

  if (isUserLoading || (isConversationsLoading && !conversations)) {
    return (
      <AppLayout>
        <InboxSkeleton />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-[calc(100vh-theme(spacing.24))] md:h-[calc(100vh-theme(spacing.28))] flex -m-4 md:-m-6 lg:-m-8">
        <div className={cn("w-full md:w-1/3 lg:w-1/4 border-r border-border flex flex-col", {
          "hidden md:flex": selectedConversation,
        })}>
          <ConversationList
            conversations={conversations || []}
            selectedConversation={selectedConversation}
            onSelectConversation={handleSelectConversation}
          />
        </div>
        <div className={cn("w-full md:w-2/3 lg:w-3/4 flex flex-col", {
          "flex": selectedConversation,
          "hidden md:flex": !selectedConversation,
        })}>
          {selectedConversation && user ? (
            <ChatWindow
              key={selectedConversation.id}
              conversation={selectedConversation}
              userId={user.uid}
              onBack={() => setSelectedConversation(null)}
              onOpenLeadDetails={() => setIsDrawerOpen(true)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground p-4">
              {conversationsError && (
                  <div className="text-destructive">
                      <p>Ocorreu um erro ao carregar as conversas.</p>
                      <p className="text-xs">{conversationsError.message}</p>
                  </div>
              )}
              {!conversationsError && conversations && conversations.length === 0 && (
                <>
                  <MessageSquare className="h-12 w-12 mb-4" />
                  <h2 className="text-xl font-semibold">Nenhuma conversa encontrada</h2>
                  <p className="max-w-xs mt-1">Conecte seu WhatsApp para começar a receber mensagens ou pressione Ctrl+T para simular uma.</p>
                </>
              )}
               {!conversationsError && conversations && conversations.length > 0 && (
                 <>
                  <MessageSquare className="h-12 w-12 mb-4" />
                  <h2 className="text-xl font-semibold">Selecione uma conversa</h2>
                  <p className="max-w-xs mt-1">Escolha uma conversa da lista para ver as mensagens.</p>
                 </>
               )}
            </div>
          )}
        </div>
        {selectedLead && (
          <LeadDrawer
            lead={selectedLead}
            isOpen={isDrawerOpen}
            onOpenChange={setIsDrawerOpen}
          />
        )}
      </div>
    </AppLayout>
  );
}
