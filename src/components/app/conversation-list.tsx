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

export default function ConversationList({
  conversations,
  selectedConversation,
  onSelectConversation,
}: ConversationListProps) {
  return (
    <div className="flex flex-col h-full bg-card">
      <div className="p-4 space-y-4 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar..." className="pl-8" />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <Button
              key={filter.value}
              variant={filter.value === 'all' ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-7"
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>
      <ScrollArea className="flex-1">
        {conversations.length > 0 ? (
            <div className="flex flex-col">
            {conversations.map((conv) => (
                <button
                key={conv.id}
                onClick={() => onSelectConversation(conv)}
                className={cn(
                    'flex p-4 border-b text-left hover:bg-accent/50 focus:outline-none focus:bg-accent',
                    selectedConversation?.id === conv.id && 'bg-accent'
                )}
                >
                <Avatar className="h-10 w-10 mr-4">
                    <AvatarImage src={conv.contact.avatarUrl} alt={conv.contact.name} />
                    <AvatarFallback>{conv.contact.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                    <h3 className="font-semibold truncate">{conv.contact.name}</h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {conv.lastContactISO ? formatTimestamp(conv.lastContactISO) : ''}
                    </span>
                    </div>
                    <div className="flex justify-between items-start">
                    <p className="text-sm text-muted-foreground truncate pr-2">
                        {conv.messages?.length > 0 ? conv.messages[conv.messages.length - 1].text : 'Nenhuma mensagem'}
                    </p>
                    <div className="flex items-center space-x-1 flex-shrink-0">
                        {conv.unreadCount > 0 && (
                        <div className="flex items-center justify-center bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 font-semibold">
                            {conv.unreadCount}
                        </div>
                        )}
                        <SlaBadge status={conv.slaStatus} />
                    </div>
                    </div>
                    {conv.tags && conv.tags.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                            {conv.tags.slice(0, 2).map(tag => (
                                <TagBadge key={tag.id} tag={tag} />
                            ))}
                        </div>
                    )}
                </div>
                </button>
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
