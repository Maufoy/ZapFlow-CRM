'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { collection, doc, collectionGroup, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import type { Conversation, Message } from '@/lib/types';
import { cn } from '@/lib/utils';
import LeadDrawer from '@/components/app/lead-drawer';
import { leads as mockLeads } from '@/lib/mock-data';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';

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

  const conversationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`), orderBy('lastContactISO', 'desc'));
  }, [firestore, user]);

  const { data: conversations, isLoading: isConversationsLoading } = useCollection<Conversation>(conversationsQuery);

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Efeito para selecionar a primeira conversa quando os dados carregam ou mudam
  useEffect(() => {
    if (conversations && conversations.length > 0 && !selectedConversation) {
      setSelectedConversation(conversations[0]);
    }
  }, [conversations, selectedConversation]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
  };
  
  // Esta função não é mais necessária, pois o chat-window irá escrever diretamente no Firestore
  const handleUpdateConversation = (updatedConversation: Conversation) => {
    if (selectedConversation && selectedConversation.id === updatedConversation.id) {
      setSelectedConversation(updatedConversation);
    }
  };

  const selectedLead = mockLeads.find(lead => lead.phone === selectedConversation?.contact.phone);
  
  if (isUserLoading || isConversationsLoading) {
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
              key={selectedConversation.id} // Chave para forçar a remontagem
              conversation={selectedConversation}
              userId={user.uid}
              onBack={() => setSelectedConversation(null)}
              onOpenLeadDetails={() => setIsDrawerOpen(true)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mb-4" />
              <h2 className="text-xl font-semibold">Nenhuma conversa selecionada</h2>
              <p className="max-w-xs mt-1">Selecione uma conversa da lista para ver as mensagens ou conecte seu WhatsApp para começar.</p>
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
