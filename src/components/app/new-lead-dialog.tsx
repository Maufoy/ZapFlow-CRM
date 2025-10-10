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
import { users, pipelineStages, tags as allTags } from '@/lib/mock-data';
import type { Lead, User, Tag } from '@/lib/types';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';

interface NewLeadDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddLead: (newLead: Lead) => void;
}

export default function NewLeadDialog({ isOpen, onOpenChange, onAddLead }: NewLeadDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [value, setValue] = useState(0);
  const [ownerId, setOwnerId] = useState<string | undefined>();
  const [stage, setStage] = useState<string | undefined>();
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);

  const handleTagChange = (checked: boolean, tag: Tag) => {
    setSelectedTags(prev => 
      checked ? [...prev, tag] : prev.filter(t => t.id !== tag.id)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users.find(u => u.id === ownerId);

    if (!name || !phone || !owner || !stage) {
      toast({
        variant: 'destructive',
        title: 'Campos obrigatórios',
        description: 'Por favor, preencha nome, telefone, dono e etapa.',
      });
      return;
    }

    const newLead: Lead = {
      id: `l${Date.now()}`,
      name,
      email,
      phone,
      value,
      owner,
      stage,
      tags: selectedTags,
      lastContactISO: new Date().toISOString(),
      slaStatus: 'verde',
      origin: 'Manual',
      utms: { source: '', medium: '', campaign: '' },
    };

    onAddLead(newLead);
    toast({
      title: 'Lead criado!',
      description: `${name} foi adicionado à sua lista de leads.`,
    });
    onOpenChange(false);
    // Reset form
    setName('');
    setEmail('');
    setPhone('');
    setValue(0);
    setOwnerId(undefined);
    setStage(undefined);
    setSelectedTags([]);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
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
              <Label htmlFor="phone" className="text-right">Telefone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="col-span-3" placeholder="+55 99 99999-9999" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="value" className="text-right">Valor (R$)</Label>
              <Input id="value" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="owner" className="text-right">Dono</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione um responsável" />
                </SelectTrigger>
                <SelectContent>
                  {users.map(user => <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stage" className="text-right">Etapa</Label>
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Selecione a etapa inicial" />
                </SelectTrigger>
                <SelectContent>
                  {pipelineStages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label className="text-right pt-2">Tags</Label>
              <div className="col-span-3 grid grid-cols-2 gap-2">
                {allTags.map(tag => (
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
