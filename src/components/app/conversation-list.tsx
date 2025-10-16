'use client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MessageSquare, Search } from 'lucide-react';
import type { Conversation } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import SlaBadge from './sla-badge';
import TagBadge from './tag-badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, isToday, isYesterday } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ConversationListProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
}

const filters = [
  { label: 'Todas', value: 'all' },
  { label: 'Atribuídas a mim', value: 'mine' },
  { label: 'Não lidas', value: 'unread' },
  { label: 'Pendentes', value: 'pending' },
  { label: 'Arquivadas', value: 'archived' },
];

function formatTimestamp(iso: string) {
  try {
    const date = new Date(iso);
    if (isToday(date)) return format(date, 'HH:mm');
    if (isYesterday(date)) return 'Ontem';
    return format(date, 'dd/MM/yy');
  } catch(e) {
    return 'agora';
  }
}

function ConversationListItem({ conversation, onSelectConversation, isSelected }: { conversation: Conversation; onSelectConversation: (c: Conversation) => void; isSelected: boolean }) {

    return (
        <button
            onClick={() => onSelectConversation(conversation)}
            className={cn(
                'flex p-4 text-left hover:bg-accent focus:outline-none focus:bg-accent rounded-lg',
                isSelected && 'bg-accent'
            )}
        >
            <Avatar className="h-10 w-10 mr-4">
                <AvatarImage src={conversation.contact.avatarUrl} alt={conversation.contact.name} />
                <AvatarFallback>{conversation.contact.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold truncate">{conversation.contact.name}</h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {conversation.lastContactISO ? formatTimestamp(conversation.lastContactISO) : ''}
                    </span>
                </div>
                <div className="flex justify-between items-start">
                    <p className="text-sm text-muted-foreground truncate pr-2">
                        {conversation.lastMessage || 'Nenhuma mensagem'}
                    </p>
                    <div className="flex items-center space-x-1 flex-shrink-0">
                        {conversation.unreadCount > 0 && (
                            <div className="flex items-center justify-center bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 font-semibold">
                                {conversation.unreadCount}
                            </div>
                        )}
                        <SlaBadge status={conversation.slaStatus} />
                    </div>
                </div>
            </div>
        </button>
    );
}


export default function ConversationList({
  conversations,
  selectedConversation,
  onSelectConversation,
}: ConversationListProps) {
  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="pb-4 space-y-4">
        <h2 className="text-xl font-bold">Todos os contatos</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar..." className="pl-8 bg-secondary border-none" />
        </div>
      </div>
      <ScrollArea className="flex-1 -mx-4">
        {conversations.length > 0 ? (
            <div className="flex flex-col gap-1 px-4">
            {conversations.map((conv) => (
                <ConversationListItem
                  key={conv.id}
                  conversation={conv}
                  onSelectConversation={onSelectConversation}
                  isSelected={selectedConversation?.id === conv.id}
                />
            ))}
            </div>
        ) : (
             <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-4">
                <MessageSquare className="h-10 w-10 mb-2" />
                <h3 className="font-semibold">Nenhuma conversa</h3>
                <p className="text-sm">Conecte sua conta do WhatsApp para sincronizar suas conversas.</p>
            </div>
        )}
      </ScrollArea>
    </div>
  );
}
