'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Conversation, Tag, User, PipelineStage } from '@/lib/types';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { BrazilFlagIcon } from '../icons';
import { collection, query, orderBy } from 'firebase/firestore';

interface NewLeadDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddLead: (newConversation: Omit<Conversation, 'id' | 'lastContactISO' | 'slaStatus' | 'unreadCount' | 'status'>) => void;
}

export default function NewLeadDialog({ isOpen, onOpenChange, onAddLead }: NewLeadDialogProps) {
  const { toast } = useToast();
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);
  const { data: users } = useCollection<User>(usersQuery);
  
  const tagsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tags'), orderBy('name', 'asc'));
  }, [firestore]);
  const { data: allTags } = useCollection<Tag>(tagsQuery);
  
  const stagesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'pipelineStages'), orderBy('order', 'asc'));
  }, [firestore]);
  const { data: pipelineStages } = useCollection<PipelineStage>(stagesQuery);


  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [ddd, setDdd] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerId, setOwnerId] = useState<string | undefined>(authUser?.uid);
  const [stageName, setStageName] = useState<string | undefined>(pipelineStages?.[0]?.name);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);

  const handleTagChange = (checked: boolean, tag: Tag) => {
    setSelectedTags(prev => 
      checked ? [...prev, tag] : prev.filter(t => t.id !== tag.id)
    );
  };
  
  const resetForm = () => {
    setName('');
    setEmail('');
    setDdd('');
    setPhone('');
    setOwnerId(authUser?.uid);
    setStageName(pipelineStages?.[0]?.name);
    setSelectedTags([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users?.find(u => u.id === ownerId);

    if (!name || !ddd || !phone || !owner || !stageName) {
      toast({
        variant: 'destructive',
        title: 'Campos obrigatórios',
        description: 'Por favor, preencha nome, telefone completo, responsável e etapa.',
      });
      return;
    }
    
    if (ddd.length !== 2 || !/^\d{2}$/.test(ddd)) {
       toast({
        variant: 'destructive',
        title: 'DDD inválido',
        description: 'O DDD deve conter exatamente 2 dígitos.',
      });
      return;
    }
    
    if (phone.length !== 9 || !/^\d{9}$/.test(phone)) {
      toast({
        variant: 'destructive',
        title: 'Número inválido',
        description: 'O número de telefone deve conter exatamente 9 dígitos.',
      });
      return;
    }

    const fullPhoneNumber = `55${ddd}${phone}`;

    const newConversationData: Omit<Conversation, 'id' | 'lastContactISO' | 'slaStatus' | 'unreadCount' | 'status'> = {
      contact: {
        id: `contact-${Date.now()}`,
        name,
        phone: fullPhoneNumber,
        ...(email && { email: email }),
        avatarUrl: `https://picsum.photos/seed/${fullPhoneNumber}/40/40`,
      },
      tags: selectedTags,
      stage: stageName,
      owner,
      origin: 'Manual',
    };

    onAddLead(newConversationData);
    onOpenChange(false);
    resetForm();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) {
        resetForm();
      }
    }}>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Criar Novo Lead</DialogTitle>
            <DialogDescription>Preencha os detalhes abaixo para adicionar um novo lead ao seu pipeline.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-6">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Nome</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" placeholder="Nome do Lead" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="col-span-3" placeholder="email@exemplo.com" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="ddd" className="text-right">Telefone</Label>
              <div className="col-span-3 flex items-center gap-2">
                 <div className="flex items-center gap-2 border border-input bg-background rounded-md px-3">
                    <BrazilFlagIcon />
                    <span className="text-sm text-muted-foreground">+55</span>
                </div>
                <Input id="ddd" value={ddd} onChange={(e) => setDdd(e.target.value.replace(/\D/g, ''))} className="w-16" placeholder="DDD" required maxLength={2} />
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="flex-1" placeholder="99999-9999" required maxLength={9} />
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="owner" className="text-right">Responsável</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione um responsável" />
                </SelectTrigger>
                <SelectContent>
                  {users?.map(user => <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stage" className="text-right">Etapa</Label>
              <Select value={stageName} onValueChange={setStageName}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione a etapa inicial" />
                </SelectTrigger>
                <SelectContent>
                  {pipelineStages?.map(s => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label className="text-right pt-2">Tags</Label>
              <div className="col-span-3 grid grid-cols-2 gap-2">
                {allTags?.map(tag => (
                  <div key={tag.id} className="flex items-center space-x-2">
                    <Checkbox 
                      id={`tag-${tag.id}`} 
                      onCheckedChange={(checked) => handleTagChange(checked as boolean, tag)}
                      checked={selectedTags.some(t => t.id === tag.id)}
                    />
                    <label
                      htmlFor={`tag-${tag.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {tag.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit">Salvar Lead</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
