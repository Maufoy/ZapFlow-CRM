'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { collection, doc, query, orderBy, getDocs, addDoc, updateDoc, increment, where, limit, serverTimestamp, getDoc } from 'firebase/firestore';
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
    // Auto-select the first conversation if none is selected
    if (conversations && conversations.length > 0 && !selectedConversation) {
      setSelectedConversation(conversations[0]);
    }
     // If a conversation is selected, make sure it's up-to-date with the latest data from the collection
     if (conversations && selectedConversation) {
      const updatedSelected = conversations.find(c => c.id === selectedConversation.id) || null;
      setSelectedConversation(updatedSelected);
    }
  }, [conversations, selectedConversation]);

  // Logic to handle incoming message events from the server
  const handleIncomingMessage = useCallback(async (eventData: any) => {
    if (!user || !firestore) return;
    
    console.log("Client: SSE event received:", eventData);
    const conversationId = eventData.conversationId;
    
    toast({
        title: "Nova Mensagem Recebida!",
        description: `De: ${eventData.pushName || conversationId}`,
    });
    
    // The useCollection hook will automatically update the UI.
    // No need for manual state updates here as the backend is the source of truth.
    // We could force a refetch or manually update the local state for instant feedback
    // but we'll rely on the real-time listener for now.

  }, [user, firestore, toast]);
      
  // Connect to the server-sent events stream
  useEffect(() => {
    if (!user) return;

    const eventSource = new EventSource(`/api/webhook?userId=${user.uid}`);

    eventSource.onopen = () => {
        console.log(`SSE connection established for user: ${user.uid}`);
    };

    eventSource.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            handleIncomingMessage(data);
        } catch (error) {
            console.error("Error parsing SSE message:", error);
        }
    };

    eventSource.onerror = (error) => {
        console.warn("SSE connection error. The browser will attempt to reconnect.", error);
    };

    return () => {
        console.log("Closing SSE connection.");
        eventSource.close();
    };
  }, [user, handleIncomingMessage]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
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
