'use client';
import {
  ArrowLeft,
  Phone,
  MoreVertical,
  ChevronsRight,
  MessageSquare,
  Trash2,
  Archive,
  MailWarning,
} from 'lucide-react';
import type { Conversation, Message, WhatsappInstance, User, PipelineStage } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import TagBadge from './tag-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import MessageBubble from './message-bubble';
import Composer from './composer';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, addDoc, doc, updateDoc, query, orderBy, deleteDoc, getDocs, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useRef, useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { sendWhatsappMessage } from '@/ai/flows/evolution-api';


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
  const { user } = useUser();
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);
  const { data: users } = useCollection<User>(usersQuery);

  const stagesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'pipelineStages'), orderBy('order', 'asc'));
  }, [firestore]);
  const { data: pipelineStages } = useCollection<PipelineStage>(stagesQuery);

  const whatsappInstancesQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/whatsappInstances`), limit(1));
  }, [firestore, user]);
  
  const { data: whatsappInstances } = useCollection<WhatsappInstance>(whatsappInstancesQuery);
  const connectedInstance = whatsappInstances?.[0];


  const messagesQuery = useMemoFirebase(() => {
    if (!userId || !conversation.id || !firestore) return null;
    return query(
        collection(firestore, `users/${userId}/conversations/${conversation.id}/messages`),
        orderBy('timeISO', 'asc')
    );
  }, [firestore, userId, conversation.id]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);
  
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
    
    if (!connectedInstance || !connectedInstance.instanceName) {
        toast({
            variant: 'destructive',
            title: "WhatsApp não conectado",
            description: "Não foi possível encontrar uma instância do WhatsApp conectada para enviar a mensagem.",
        });
        return;
    }
    if (!firestore) return;

    const messagesRef = collection(firestore, `users/${userId}/conversations/${conversation.id}/messages`);
    const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);

    const newMessage: Omit<Message, 'id'> = {
      type: 'out',
      text,
      timeISO: new Date().toISOString(),
      status: 'sent',
    };
    
    try {
      // Salva a mensagem no Firestore para exibição imediata
      await addDoc(messagesRef, newMessage);
      
      // Atualiza o status da conversa
      await updateDoc(conversationRef, {
          lastContactISO: new Date().toISOString(),
          status: 'respondido',
          unreadCount: 0
      });
      
      // Envia a mensagem via Evolution API (n8n)
      const sendResult = await sendWhatsappMessage({
        instanceName: connectedInstance.instanceName,
        number: conversation.contact.phone,
        text: text,
      });

      if (sendResult.success) {
        toast({
            title: "Mensagem enviada",
            description: "Sua mensagem foi enviada para o WhatsApp.",
        });
      } else {
         throw new Error(sendResult.error || "Erro desconhecido ao enviar para o WhatsApp");
      }

    } catch (error) {
       toast({
        variant: 'destructive',
        title: "Erro ao enviar",
        description: `Não foi possível enviar a mensagem. Detalhe: ${error instanceof Error ? error.message : 'Erro desconhecido.'}`,
      });
      console.error("Error sending message:", error);
    }
  };
  
    const handleUpdateStage = async (newStage: string) => {
        if (!firestore) return;
        const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);
        try {
            await updateDoc(conversationRef, { stage: newStage });
            toast({ title: "Etapa atualizada", description: `A conversa foi movida para ${newStage}.` });
        } catch (error) {
            toast({ variant: 'destructive', title: "Erro ao atualizar", description: "Não foi possível alterar a etapa." });
        }
    };
    
    const handleUpdateOwner = async (newOwnerId: string) => {
        const newOwner = users?.find(u => u.id === newOwnerId);
        if (!newOwner || !firestore) return;

        const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);
        try {
            await updateDoc(conversationRef, { owner: newOwner });
            toast({ title: "Responsável atualizado", description: `A conversa foi atribuída para ${newOwner.name}.` });
        } catch (error) {
            toast({ variant: 'destructive', title: "Erro ao atualizar", description: "Não foi possível alterar o responsável." });
        }
    };
    
    const handleDeleteConversation = async () => {
        if (!firestore) return;
        const conversationRef = doc(firestore, `users/${userId}/conversations/${conversation.id}`);
        try {
            // First, delete all messages in the subcollection
            const messagesRef = collection(firestore, `users/${userId}/conversations/${conversation.id}/messages`);
            const messagesSnapshot = await getDocs(messagesRef);
            const deletePromises = messagesSnapshot.docs.map(docSnapshot => deleteDoc(docSnapshot.ref));
            await Promise.all(deletePromises);

            // Then, delete the conversation itself
            await deleteDoc(conversationRef);
            
            toast({
                title: "Conversa apagada",
                description: "A conversa e todas as suas mensagens foram removidas.",
                variant: "destructive"
            });
            // onBack(); // This is implicitly handled by the collection update
        } catch (error) {
            toast({ variant: 'destructive', title: "Erro ao apagar", description: "Não foi possível remover a conversa." });
            console.error("Error deleting conversation: ", error);
        }
        setIsDeleteDialogOpen(false);
    }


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
        <div className="flex items-center gap-1">
           <Button variant="ghost" size="icon" onClick={onOpenLeadDetails} className="hidden md:inline-flex">
              <ChevronsRight className="h-5 w-5 text-muted-foreground" />
           </Button>
           <Button variant="ghost" size="icon">
              <Phone className="h-5 w-5 text-muted-foreground" />
           </Button>
           <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-5 w-5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Archive className="mr-2 h-4 w-4" />
                  Arquivar Conversa
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <MailWarning className="mr-2 h-4 w-4" />
                  Marcar como não lida
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Apagar Conversa
                  </DropdownMenuItem>
                </AlertDialogTrigger>
              </DropdownMenuContent>
            </DropdownMenu>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                    <AlertDialogDescription>
                    Esta ação não pode ser desfeita. Isso irá apagar permanentemente a conversa e todas as suas mensagens do servidor.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteConversation} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
                        Sim, apagar conversa
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
           </AlertDialog>
        </div>
      </div>
      
      <div className="p-3 border-b flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Etapa:</span>
            <Select defaultValue={conversation.stage} onValueChange={handleUpdateStage}>
                <SelectTrigger className="h-7 text-xs w-[120px] bg-secondary border-none">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {pipelineStages?.map(stage => <SelectItem key={stage.id} value={stage.name}>{stage.name}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Responsável:</span>
             <Select defaultValue={conversation.owner.id} onValueChange={handleUpdateOwner}>
                <SelectTrigger className="h-7 text-xs w-[120px] bg-secondary border-none">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {users?.map(user => <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>)}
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

      <Composer onSendMessage={handleSendMessage} />
    </div>
  );
}
