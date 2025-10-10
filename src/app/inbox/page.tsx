'use client';
import { useState } from 'react';
import AppLayout from '@/components/app/app-layout';
import ConversationList from '@/components/app/conversation-list';
import ChatWindow from '@/components/app/chat-window';
import { conversations as mockConversations } from '@/lib/mock-data';
import type { Conversation } from '@/lib/types';
import { cn } from '@/lib/utils';
import LeadDrawer from '@/components/app/lead-drawer';
import { leads } from '@/lib/mock-data';

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(conversations[0]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
  };
  
  const handleUpdateConversation = (updatedConversation: Conversation) => {
    setConversations(prev => prev.map(c => c.id === updatedConversation.id ? updatedConversation : c));
    if (selectedConversation && selectedConversation.id === updatedConversation.id) {
      setSelectedConversation(updatedConversation);
    }
  };

  const selectedLead = leads.find(lead => lead.phone === selectedConversation?.contact.phone);

  return (
    <AppLayout>
      <div className="h-[calc(100vh-theme(spacing.24))] md:h-[calc(100vh-theme(spacing.28))] flex -m-4 md:-m-6 lg:-m-8">
        <div className={cn("w-full md:w-1/3 lg:w-1/4 border-r border-border flex flex-col", {
          "hidden md:flex": selectedConversation,
        })}>
          <ConversationList
            conversations={conversations}
            selectedConversation={selectedConversation}
            onSelectConversation={handleSelectConversation}
          />
        </div>
        <div className={cn("w-full md:w-2/3 lg:w-3/4 flex flex-col", {
          "flex": selectedConversation,
          "hidden md:flex": !selectedConversation,
        })}>
          {selectedConversation ? (
            <ChatWindow
              conversation={selectedConversation}
              onUpdateConversation={handleUpdateConversation}
              onBack={() => setSelectedConversation(null)}
              onOpenLeadDetails={() => setIsDrawerOpen(true)}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              Selecione uma conversa para começar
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
