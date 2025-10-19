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
import { useState, useMemo, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { BrazilFlagIcon } from '../icons';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { users } from '@/lib/mock-data';
import TagBadge from './tag-badge';
import { Plus } from 'lucide-react';

interface NewLeadDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddLead: (newConversation: Omit<Conversation, 'id' | 'lastContactISO' | 'slaStatus' | 'unreadCount' | 'status'>) => void;
}

export default function NewLeadDialog({ isOpen, onOpenChange, onAddLead }: NewLeadDialogProps) {
  const { toast } = useToast();
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  
  const tagsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tags'), orderBy('name', 'asc'));
  }, [firestore]);
  const { data: allTags } = useCollection<Tag>(tagsQuery);
  
  const stagesQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, `users/${authUser.uid}/pipelineStages`), orderBy('order', 'asc'));
  }, [firestore, authUser]);
  const { data: pipelineStages } = useCollection<PipelineStage>(stagesQuery);


  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [ddd, setDdd] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerId, setOwnerId] = useState<string | undefined>(authUser?.uid);
  const [stageName, setStageName] = useState<string | undefined>();
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);

  useEffect(() => {
      if (pipelineStages && pipelineStages.length > 0 && !stageName) {
        setStageName(pipelineStages[0].name);
      }
  }, [pipelineStages, stageName]);

  const handleTagChange = (tag: Tag) => {
    setSelectedTags(prev => {
        const isApplied = prev.some(t => t.id === tag.id);
        if (isApplied) {
            return prev.filter(t => t.id !== tag.id);
        } else {
            return [...prev, tag];
        }
    });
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

    if (!authUser) {
         toast({
            variant: 'destructive',
            title: 'Erro de autenticação',
            description: 'Utilizador não autenticado.',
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
      userId: authUser.uid,
      value: 0,
      lastMessage: 'Lead criado manualmente',
    };

    onAddLead(newConversationData);
    onOpenChange(false);
    resetForm();
  };
  
  const selectedTagIds = useMemo(() => new Set(selectedTags.map(t => t.id)), [selectedTags]);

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
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Tags</Label>
              <div className="col-span-3 flex flex-wrap items-center gap-2">
                  {selectedTags.map(tag => (
                      <TagBadge key={tag.id} tag={tag} />
                  ))}
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" className="h-6 w-6 text-muted-foreground">
                              <Plus className="h-3 w-3" />
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                          <DropdownMenuLabel>Aplicar tags</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {allTags?.map(tag => (
                              <DropdownMenuCheckboxItem
                                  key={tag.id}
                                  checked={selectedTagIds.has(tag.id)}
                                  onCheckedChange={() => handleTagChange(tag)}
                                  onSelect={(e) => e.preventDefault()}
                              >
                                  {tag.name}
                              </DropdownMenuCheckboxItem>
                          ))}
                      </DropdownMenuContent>
                  </DropdownMenu>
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