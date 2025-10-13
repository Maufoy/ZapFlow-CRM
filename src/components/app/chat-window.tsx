'use client';
import {
  ArrowLeft,
  Phone,
  MoreVertical,
  ChevronsRight,
  MessageSquare,
} from 'lucide-react';
import type { Conversation, Message } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import TagBadge from './tag-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { pipelineStages, users } from '@/lib/mock-data';
import MessageBubble from './message-bubble';
import Composer from './composer';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useRef } from 'react';

interface ChatWindowProps {
  conversation: Conversation;
  userId: string;
  onBack: () => void;
  onOpenLeadDetails: () => void;
}

export default function ChatWindow({
  conversation,
  userId,
  onBack,
  onOpenLeadDetails,
}: ChatWindowProps) {

  const firestore = useFirestore();
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const messagesQuery = useMemoFirebase(() => {
    if (!userId || !conversation.id) return null;
    return query(
        collection(firestore, `users/${userId}/conversations/${conversation.id}/messages`),
        orderBy('timeISO', 'asc')
    );
  }, [firestore, userId, conversation.id]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);
  
  // Scroll to bottom when messages load or new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
        const scrollableView = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (scrollableView) {
            scrollableView.scrollTop = scrollableView.scrollHeight;
        }
    }
  }, [messages]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const messagesRef = collection(firestore, `users/${userId}/conversations/${conversation.id}/messages`);
    const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);

    const newMessage: Omit<Message, 'id'> = {
      type: 'out',
      text,
      timeISO: new Date().toISOString(),
      status: 'sent',
    };
    
    try {
      await addDoc(messagesRef, newMessage);
      await updateDoc(conversationRef, {
          lastContactISO: new Date().toISOString(),
          status: 'respondido',
          unreadCount: 0
      });
      toast({
        title: "Mensagem enviada",
        description: "Sua resposta foi enviada e salva.",
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: "Erro ao enviar",
        description: "Não foi possível enviar a mensagem.",
      });
      console.error("Error sending message:", error);
    }
  };
  
    const handleUpdateStage = async (newStage: string) => {
        const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);
        try {
            await updateDoc(conversationRef, { stage: newStage });
            toast({ title: "Etapa atualizada", description: `A conversa foi movida para ${newStage}.` });
        } catch (error) {
            toast({ variant: 'destructive', title: "Erro ao atualizar", description: "Não foi possível alterar a etapa." });
        }
    };
    
    const handleUpdateOwner = async (newOwnerId: string) => {
        const newOwner = users.find(u => u.id === newOwnerId);
        if (!newOwner) return;

        const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);
        try {
            // Em uma app real, isso moveria o documento para a subcoleção do novo usuário.
            // Por simplicidade aqui, apenas atualizamos o campo.
            await updateDoc(conversationRef, { owner: newOwner });
            toast({ title: "Dono atualizado", description: `A conversa foi atribuída para ${newOwner.name}.` });
        } catch (error) {
            toast({ variant: 'destructive', title: "Erro ao atualizar", description: "Não foi possível alterar o dono." });
        }
    };


  if (!conversation) {
    return (
      <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center text-muted-foreground">
        <MessageSquare className="h-12 w-12 mb-4" />
        <h2 className="text-xl font-semibold">Selecione uma conversa</h2>
        <p className="max-w-xs mt-1">Escolha uma conversa da lista à esquerda para começar a conversar.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center p-3 border-b">
        <Button variant="ghost" size="icon" className="md:hidden mr-2" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={conversation.contact.avatarUrl} alt={conversation.contact.name} />
          <AvatarFallback>{conversation.contact.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h2 className="font-semibold">{conversation.contact.name}</h2>
          <p className="text-sm text-muted-foreground">{conversation.contact.phone}</p>
        </div>
        <div className="flex items-center gap-2">
           <Button variant="ghost" size="icon" onClick={onOpenLeadDetails} className="hidden md:inline-flex">
              <ChevronsRight className="h-5 w-5 text-muted-foreground" />
           </Button>
           <Button variant="ghost" size="icon">
              <Phone className="h-5 w-5 text-muted-foreground" />
           </Button>
           <Button variant="ghost" size="icon">
              <MoreVertical className="h-5 w-5 text-muted-foreground" />
           </Button>
        </div>
      </div>
      
      {/* Lead Info Bar */}
      <div className="p-3 border-b flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Etapa:</span>
            <Select defaultValue={conversation.stage} onValueChange={handleUpdateStage}>
                <SelectTrigger className="h-7 text-xs w-[120px] bg-secondary border-none">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {pipelineStages.map(stage => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Dono:</span>
             <Select defaultValue={conversation.owner.id} onValueChange={handleUpdateOwner}>
                <SelectTrigger className="h-7 text-xs w-[120px] bg-secondary border-none">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {users.map(user => <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
            <span className="text-muted-foreground mr-1">Tags:</span>
            {conversation.tags.map(tag => (
                <TagBadge key={tag.id} tag={tag} />
            ))}
            <Button variant="outline" size="icon" className="h-6 w-6 text-muted-foreground">+</Button>
        </div>
         <Button variant="ghost" size="sm" onClick={onOpenLeadDetails} className="md:hidden ml-auto">
            Ver detalhes
         </Button>
      </div>

      {/* Message Area */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {isLoadingMessages ? (
            <p className="text-center text-muted-foreground">Carregando mensagens...</p>
          ) : (
            messages?.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))
          )}
        </div>
      </ScrollArea>

      {/* Composer */}
      <Composer onSendMessage={handleSendMessage} />
    </div>
  );
}
