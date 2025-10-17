'use client';
import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { collection, doc, query, orderBy, updateDoc, where, limit } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import type { Conversation, Message, Contact, User, Lead, Template } from '@/lib/types';
import { cn } from '@/lib/utils';
import LeadDrawer from '@/components/app/lead-drawer';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';

function InboxSkeleton() {
  return (
    <div className="h-[calc(100vh-theme(spacing.24))] md:h-[calc(100vh-theme(spacing.28))] flex -m-4 md:-m-6 lg:-m-8">
      <div className="w-full md:w-1/3 lg:w-1/4 border-r border-border flex flex-col p-4 gap-2 bg-card">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-10 w-full" />
        <div className="mt-2 space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-2">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden md:flex w-2/3 lg:w-3/4 flex-col items-center justify-center bg-background">
        <MessageSquare className="h-16 w-16 text-muted-foreground/20" />
      </div>
    </div>
  );
}

function InboxPageContent() {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  const conversationsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`), orderBy('lastContactISO', 'desc'));
  }, [firestore, user]);

  const { data: conversations, isLoading: isConversationsLoading, error: conversationsError } = useCollection<Conversation>(conversationsQuery);
  
  const templatesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'templates'), where('userId', '==', user.uid), orderBy('title', 'asc'));
  }, [firestore, user]);
  const { data: templates, isLoading: isLoadingTemplates } = useCollection<Template>(templatesQuery);

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleSelectConversation = useCallback((conversation: Conversation) => {
    setSelectedConversation(conversation);
    if (conversation.unreadCount > 0 && firestore && user) {
        const convRef = doc(firestore, `users/${user.uid}/conversations/${conversation.id}`);
        updateDoc(convRef, { unreadCount: 0, status: 'respondido' }).catch(console.error);
    }
  }, [firestore, user]);

   useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, isClient, router]);
  
  useEffect(() => {
    if (!conversations || conversations.length === 0) return;

    const conversationIdFromUrl = searchParams.get('conversationId');

    if (conversationIdFromUrl) {
      const conversationToSelect = conversations.find(c => c.id === conversationIdFromUrl);
      if (conversationToSelect) {
        handleSelectConversation(conversationToSelect);
        // Clean the URL param after selection
        router.replace('/inbox', { scroll: false });
      }
    } else if (!selectedConversation) {
      // Auto-select the first conversation if none is selected from URL
      handleSelectConversation(conversations[0]);
    }
     // If a conversation is selected, make sure it's up-to-date with the latest data from the collection
     if (conversations && selectedConversation) {
      const updatedSelected = conversations.find(c => c.id === selectedConversation.id) || null;
      setSelectedConversation(updatedSelected);
    }
  }, [conversations, searchParams, router, handleSelectConversation, selectedConversation]);

  const selectedLead = useMemo(() => {
    if (!selectedConversation) return null;
    return {
      id: selectedConversation.id,
      name: selectedConversation.contact.name,
      phone: selectedConversation.contact.phone,
      email: selectedConversation.contact.email || '',
      stage: selectedConversation.stage,
      owner: selectedConversation.owner,
      value: selectedConversation.value || 0,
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
        <div className={cn("w-full md:w-[380px] border-r border-border flex-col", {
          "hidden md:flex": selectedConversation,
          "flex": !selectedConversation
        })}>
          <ConversationList
            conversations={conversations || []}
            selectedConversation={selectedConversation}
            onSelectConversation={handleSelectConversation}
          />
        </div>
        <div className={cn("w-full flex-1 flex-col", {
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
              templates={templates}
              isLoadingTemplates={isLoadingTemplates}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground p-4 bg-background">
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

export default function InboxPage() {
    return (
        <Suspense fallback={<InboxSkeleton />}>
            <InboxPageContent />
        </Suspense>
    )
}
