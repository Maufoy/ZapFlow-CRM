'use client';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import type { Lead, User, PipelineStage, Tag } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Button } from '../ui/button';
import TagBadge from './tag-badge';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, doc, updateDoc, arrayUnion, arrayRemove, where } from 'firebase/firestore';
import { users as mockUsers } from '@/lib/mock-data';
import { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuCheckboxItem } from '../ui/dropdown-menu';


interface LeadDrawerProps {
  lead: Lead;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function LeadDrawer({ lead, isOpen, onOpenChange }: LeadDrawerProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [stage, setStage] = useState(lead.stage);
  const [ownerId, setOwnerId] = useState(lead.owner.id);
  const [value, setValue] = useState(lead.value);
  const [tags, setTags] = useState<Tag[]>(lead.tags);
  const [isSaving, setIsSaving] = useState(false);

  // Using mock users to avoid permission errors
  const users = mockUsers;

  useEffect(() => {
    setStage(lead.stage);
    setOwnerId(lead.owner.id);
    setValue(lead.value);
    setTags(lead.tags);
  }, [lead]);

  const stagesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'pipelineStages'), where('userId', '==', user.uid), orderBy('order', 'asc'));
  }, [firestore, user]);
  const { data: pipelineStages } = useCollection<PipelineStage>(stagesQuery);

  const allTagsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tags'), orderBy('name', 'asc'));
  }, [firestore]);
  const { data: allTags } = useCollection<Tag>(allTagsQuery);
  
  const hasChanges = useMemo(() => {
      const tagsChanged = tags.length !== lead.tags.length || tags.some((t, i) => t.id !== lead.tags[i]?.id);
      return stage !== lead.stage || ownerId !== lead.owner.id || value !== lead.value || tagsChanged;
  }, [stage, ownerId, value, tags, lead]);

  const handleTagToggle = (tag: Tag) => {
    setTags(currentTags => {
        const isApplied = currentTags.some(t => t.id === tag.id);
        if (isApplied) {
            return currentTags.filter(t => t.id !== tag.id);
        } else {
            return [...currentTags, tag];
        }
    });
  }

  const handleSaveChanges = async () => {
    if (!user || !firestore || !hasChanges) return;

    setIsSaving(true);
    const conversationRef = doc(firestore, `users/${user.uid}/conversations/${lead.id}`);
    
    try {
        const newOwner = users?.find(u => u.id === ownerId);
        if (!newOwner) {
            throw new Error("Responsável selecionado não é válido.");
        }

        const updatedData: Record<string, any> = {
            stage,
            owner: newOwner,
            value: Number(value) || 0,
            tags,
        };
        
        await updateDoc(conversationRef, updatedData);

        toast({
            title: "Lead atualizado!",
            description: "As informações do lead foram salvas com sucesso.",
        });
        onOpenChange(false); // Close drawer on success
    } catch (error) {
        console.error("Error updating lead:", error);
        toast({
            variant: 'destructive',
            title: "Erro ao salvar",
            description: "Não foi possível atualizar as informações do lead."
        });
    } finally {
        setIsSaving(false);
    }
  };

  const leadTagIds = useMemo(() => new Set(tags.map(t => t.id)), [tags]);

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
        <Tabs defaultValue="resumo" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-6 mt-4">
            <TabsTrigger value="resumo">Resumo</TabsTrigger>
            <TabsTrigger value="atividades">Atividades</TabsTrigger>
            <TabsTrigger value="timeline">Linha do Tempo</TabsTrigger>
          </TabsList>
          <div className="flex-1 overflow-y-auto">
            <TabsContent value="resumo" asChild>
                <ScrollArea className="h-full">
                    <div className="px-6 py-4 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="value">Valor Estimado (R$)</Label>
                            <Input id="value" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="owner">Responsável</Label>
                            <Select value={ownerId} onValueChange={setOwnerId}>
                                <SelectTrigger id="owner"><SelectValue /></SelectTrigger>
                                <SelectContent>{users?.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="stage">Etapa</Label>
                            <Select value={stage} onValueChange={setStage}>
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
                            <div className="flex flex-wrap items-center gap-2">
                                {tags.map(tag => <TagBadge key={tag.id} tag={tag} />)}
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
                                                checked={leadTagIds.has(tag.id)}
                                                onCheckedChange={() => handleTagToggle(tag)}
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
                </ScrollArea>
            </TabsContent>
            <TabsContent value="atividades" className="h-full flex items-center justify-center">
                <p className="text-muted-foreground">Nenhuma atividade registrada.</p>
            </TabsContent>
            <TabsContent value="timeline" className="h-full flex items-center justify-center">
                <p className="text-muted-foreground">Histórico de status em breve.</p>
            </TabsContent>
          </div>
        </Tabs>
        <SheetFooter className="p-6 border-t bg-background">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
                Cancelar
            </Button>
            <Button onClick={handleSaveChanges} disabled={!hasChanges || isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar Alterações
            </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
