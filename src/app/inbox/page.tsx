'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { collection, doc, query, orderBy, getDocs, addDoc, updateDoc, increment, where, limit, serverTimestamp } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import type { Conversation, Message, Contact, User, Lead } from '@/lib/types';
import { cn } from '@/lib/utils';
import LeadDrawer from '@/components/app/lead-drawer';
import { users as mockUsers } from '@/lib/mock-data';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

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
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  const conversationsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`), orderBy('lastContactISO', 'desc'));
  }, [firestore, user]);

  const { data: conversations, isLoading: isConversationsLoading, error: conversationsError } = useCollection<Conversation>(conversationsQuery);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

   useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, isClient, router]);
  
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
  const handleIncomingMessage = useCallback(async (webhookData: any) => {
    if (!user || !firestore) return;
    
    console.log("Processando webhookData:", webhookData);

    // O n8n pode enviar um array, pegamos o primeiro item. Também verificamos se há um objeto `body`
    const data = (Array.isArray(webhookData) ? webhookData[0] : webhookData)?.body || webhookData;

    try {
        // Extrai os campos do corpo da mensagem, adaptando-se a múltiplos formatos
        const sender = data.sender || data.data?.key?.remoteJid;
        const text = data.text || data.data?.message?.conversation || data.data?.message?.extendedTextMessage?.text;
        const ownerId = data.ownerId || data.instance;
        const pushName = data.pushName || data.data?.pushName;
        // O Evolution API não parece enviar a URL da foto no webhook 'message-upsert'
        const profilePicUrl = data.profilePicUrl || ''; 

        if (!sender || !text || !ownerId) {
            console.log("Mensagem recebida ignorada: dados essenciais ausentes.", { sender, text, ownerId });
            return;
        }

        const phone = sender.split('@')[0];

        // Garante que a mensagem é para o usuário logado
        const ownerUser = mockUsers.find(u => u.id === ownerId);
        if (!ownerUser) {
            console.warn(`OwnerId "${ownerId}" não encontrado nos usuários mock. A mensagem será processada, mas pode não ser atribuída corretamente.`);
        }
      
      const conversationsRef = collection(firestore, `users/${user.uid}/conversations`);
      const q = query(conversationsRef, where('contact.phone', '==', phone), limit(1));
      const querySnapshot = await getDocs(q);

      let conversationId: string;
      let isNew = false;
      
      if (querySnapshot.empty) {
        isNew = true;
        // Cria um novo contato usando os dados recebidos do webhook
        const newContact: Contact = {
          id: `contact-${Date.now()}`,
          name: pushName || `Contato (${phone})`, // Usa o nome do WhatsApp ou um fallback
          phone: phone,
          avatarUrl: profilePicUrl,
        };
        
        const newConversationData: Omit<Conversation, 'id'> = {
          contact: newContact,
          owner: ownerUser || mockUsers[0], // Fallback para o primeiro usuário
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
        // Atualiza a conversa existente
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
        description: `De: ${pushName || phone}`,
      });

    } catch (e: any) {
      console.error("Erro ao processar mensagem recebida:", e);
      toast({ variant: 'destructive', title: "Erro no Cliente", description: `Não foi possível processar a mensagem: ${e.message}` });
    }
  }, [user, firestore, toast]);
      
  // Conectar ao stream de eventos do servidor (SSE)
  useEffect(() => {
    const eventSource = new EventSource('/api/webhook');

    eventSource.onopen = () => {
        console.log("Conexão SSE estabelecida com /api/webhook");
    };

    eventSource.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            console.log("Mensagem recebida do servidor:", data);
            handleIncomingMessage(data);
        } catch (error) {
            console.error("Erro ao parsear mensagem SSE:", error);
        }
    };

    eventSource.onerror = (error) => {
        console.log("Conexão SSE fechada ou com erro. O navegador tentará reconectar.");
        eventSource.close();
    };

    // Cleanup: fechar a conexão quando o componente for desmontado
    return () => {
        console.log("Fechando conexão SSE.");
        eventSource.close();
    };
  }, [handleIncomingMessage]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    // Marcar como lida ao selecionar
    if (conversation.unreadCount > 0 && firestore && user) {
        const convRef = doc(firestore, `users/${user.uid}/conversations/${conversation.id}`);
        updateDoc(convRef, { unreadCount: 0, status: 'respondido' }).catch(console.error);
    }
  };

  const selectedLead = useMemo(() => {
    if (!selectedConversation) return null;
    return {
      id: selectedConversation.id,
      name: selectedConversation.contact.name,
      phone: selectedConversation.contact.phone,
      email: selectedConversation.contact.email || '',
      stage: selectedConversation.stage,
      owner: selectedConversation.owner,
      value: 500, // TODO: This should come from the conversation/lead data
      origin: selectedConversation.origin,
      utms: { source: '', medium: '', campaign: '' }, // TODO
      tags: selectedConversation.tags,
      lastContactISO: selectedConversation.lastContactISO,
      slaStatus: selectedConversation.slaStatus,
    } as Lead;
  }, [selectedConversation]);


  if (!isClient || isAuthLoading || isConversationsLoading || !user) {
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
                  <p className="max-w-xs mt-1">Conecte seu WhatsApp para começar a receber mensagens.</p>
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
