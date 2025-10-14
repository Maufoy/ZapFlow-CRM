'use client';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import type { Lead, User, PipelineStage } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Button } from '../ui/button';
import TagBadge from './tag-badge';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';


interface LeadDrawerProps {
  lead: Lead;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function LeadDrawer({ lead, isOpen, onOpenChange }: LeadDrawerProps) {
  const firestore = useFirestore();
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'))
  }, [firestore]);
  const { data: users } = useCollection<User>(usersQuery);
  
  const stagesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'pipelineStages'), orderBy('order', 'asc'));
  }, [firestore]);
  const { data: pipelineStages } = useCollection<PipelineStage>(stagesQuery);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={`https://picsum.photos/seed/${lead.id}/48/48`} />
              <AvatarFallback>{lead.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <SheetTitle className="text-xl">{lead.name}</SheetTitle>
              <SheetDescription>{lead.phone}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <Separator />
        <Tabs defaultValue="resumo" className="flex-1 flex flex-col">
          <TabsList className="mx-6 mt-4">
            <TabsTrigger value="resumo">Resumo</TabsTrigger>
            <TabsTrigger value="atividades">Atividades</TabsTrigger>
            <TabsTrigger value="timeline">Linha do Tempo</TabsTrigger>
          </TabsList>
          <TabsContent value="resumo" className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
             <div className="space-y-2">
                <Label htmlFor="value">Valor Estimado (R$)</Label>
                <Input id="value" defaultValue={lead.value.toFixed(2)} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="owner">Responsável</Label>
                <Select defaultValue={lead.owner.id}>
                    <SelectTrigger id="owner"><SelectValue /></SelectTrigger>
                    <SelectContent>{users?.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="stage">Etapa</Label>
                 <Select defaultValue={lead.stage}>
                    <SelectTrigger id="stage"><SelectValue /></SelectTrigger>
                    <SelectContent>{pipelineStages?.map(s => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Origem</Label>
                <p className="text-sm text-muted-foreground p-2 bg-secondary rounded-md">{lead.origin} ({lead.utms.source}/{lead.utms.medium})</p>
            </div>
            <div className="space-y-2">
                <Label>Tags</Label>
                <div className="flex flex-wrap gap-2">
                    {lead.tags.map(tag => <TagBadge key={tag.id} tag={tag} />)}
                </div>
            </div>
             <div className="flex gap-2 pt-4">
                <Button className="flex-1">Adicionar atividade</Button>
                <Button variant="secondary" className="flex-1">Agendar lembrete</Button>
             </div>
          </TabsContent>
          <TabsContent value="atividades" className="flex-1 flex items-center justify-center">
            <p className="text-muted-foreground">Nenhuma atividade registrada.</p>
          </TabsContent>
          <TabsContent value="timeline" className="flex-1 flex items-center justify-center">
             <p className="text-muted-foreground">Histórico de status em breve.</p>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
