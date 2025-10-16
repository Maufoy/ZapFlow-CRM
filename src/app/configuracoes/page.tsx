'use client';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { COMPANY } from '@/lib/company';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, QrCode, Loader2, AlertCircle, KeyRound, CheckCircle, Trash2, GripVertical, RefreshCw, BookText } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Image from 'next/image';
import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { getWhatsappConnectionQrCode, getWhatsappInstanceStatus } from '@/ai/flows/evolution-api';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, deleteDoc, query, where, getDocs, updateDoc, setDoc, limit, orderBy, writeBatch } from 'firebase/firestore';
import type { WhatsappInstance, User, Tag, PipelineStage, Template } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import TagBadge from '@/components/app/tag-badge';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { users as mockUsers } from '@/lib/mock-data';
import { createWhatsappInstance } from './actions';
import { createTemplate, deleteTemplate, getTemplates } from './templates/actions';
import { Textarea } from '@/components/ui/textarea';


function GeneralTab() {
  const { toast } = useToast();
  const handleSave = () => {
    toast({ title: 'Salvo localmente', description: 'As configurações gerais foram salvas.' });
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Geral</CardTitle>
        <CardDescription>Gerencie as configurações da sua empresa.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="companyName">Nome da Empresa</Label>
          <Input id="companyName" defaultValue={COMPANY.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="logoUrl">URL do Logo</Label>
          <Input id="logoUrl" defaultValue={COMPANY.logoUrl} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="domainLabel">Domínio</Label>
          <Input id="domainLabel" defaultValue={COMPANY.domainLabel} readOnly />
        </div>
        <Button onClick={handleSave}>Salvar Alterações</Button>
      </CardContent>
    </Card>
  )
}


function UsersTab() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [isLoading, setIsLoading] = useState(false);

  const handleInvite = () => {
    // TODO: Implement proper user invitation flow
    toast({
      title: 'Funcionalidade em desenvolvimento',
      description: 'O convite de novos usuários será implementado em breve.',
    });
  };

  const handleDeleteUser = async (userId: string) => {
    if(users.length === 1) {
        toast({
            variant: 'destructive',
            title: 'Não é possível remover o único usuário',
            description: 'Você não pode remover o último usuário da equipe.',
        });
        return;
    }
    // This is now a mock operation
    setUsers(prevUsers => prevUsers.filter(u => u.id !== userId));
    toast({
        title: 'Usuário removido (simulação)',
        description: 'O usuário foi removido da lista local.',
      });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>Equipe</CardTitle>
            <CardDescription>Gerencie os membros da sua equipe e suas permissões.</CardDescription>
        </div>
        <Button onClick={handleInvite}>Convidar usuário</Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p>Carregando usuários...</p>
        ) : (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {users?.map(user => (
                    <TableRow key={user.id}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                                    <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{user.name}</p>
                                    <p className="text-sm text-muted-foreground">{user.email}</p>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell className="capitalize">{user.role}</TableCell>
                        <TableCell>
                            <Badge variant={user.active ? 'secondary' : 'outline'}>
                                {user.active ? 'Ativo' : 'Inativo'}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                           <AlertDialog>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>Editar permissões</DropdownMenuItem>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive">Desativar usuário</DropdownMenuItem>
                                  </AlertDialogTrigger>
                                </DropdownMenuContent>
                              </DropdownMenu>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Esta ação não pode ser desfeita. O usuário será permanentemente removido.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteUser(user.id)}>
                                    Sim, remover
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
        )}
      </CardContent>
    </Card>
  )
}

function TemplateForm({ onSave, isSaving }: { onSave: (payload: { title: string, body: string, category: string }) => void, isSaving: boolean }) {
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [category, setCategory] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ title, body, category });
        // Reset form fields after submission
        setTitle('');
        setBody('');
        setCategory('');
    };

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="title" className="text-right">
                    Título
                </Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="col-span-3" required />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="body" className="text-right mt-2">
                    Mensagem
                </Label>
                <Textarea id="body" value={body} onChange={(e) => setBody(e.target.value)} className="col-span-3" rows={4} required />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category" className="text-right">
                    Categoria
                </Label>
                <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} className="col-span-3" placeholder="Ex: Boas-vindas (opcional)" />
            </div>
            <DialogFooter>
                <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Salvar Template
                </Button>
            </DialogFooter>
        </form>
    );
}

function TemplatesTab() {
    const { toast } = useToast();
    const { user } = useUser();
    const [templates, setTemplates] = useState<Template[]>([]);
    const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    
    const fetchTemplates = useCallback(async () => {
        if (!user) return;
        setIsLoadingTemplates(true);
        const result = await getTemplates({ userId: user.uid });
        if (result.success && result.templates) {
            setTemplates(result.templates);
        } else {
            toast({ variant: 'destructive', title: 'Erro ao carregar templates', description: result.error });
        }
        setIsLoadingTemplates(false);
    }, [user, toast]);

    useEffect(() => {
        if(user) {
            fetchTemplates();
        }
    }, [user, fetchTemplates]);


    const handleCreateTemplate = async (payload: { title: string, body: string, category: string }) => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Erro de autenticação', description: 'Usuário não encontrado.' });
            return;
        }
        setIsSaving(true);
        const result = await createTemplate({ ...payload, userId: user.uid });
        if (result.success) {
            toast({ title: "Template criado!", description: "Sua mensagem rápida foi salva." });
            setIsDialogOpen(false);
            fetchTemplates(); // Re-fetch templates
        } else {
            toast({ variant: 'destructive', title: "Erro ao criar", description: result.error });
        }
        setIsSaving(false);
    };

    const handleDeleteTemplate = async (templateId: string) => {
         if (!user) {
            toast({ variant: 'destructive', title: 'Erro de autenticação', description: 'Usuário não encontrado.' });
            return;
        }
        const result = await deleteTemplate({ templateId, userId: user.uid });
        if (result.success) {
            toast({ title: "Template apagado", description: "A mensagem rápida foi removida.", variant: "destructive" });
            fetchTemplates(); // Re-fetch templates
        } else {
            toast({ variant: 'destructive', title: "Erro ao apagar", description: result.error });
        }
    };
    
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Templates de Mensagem</CardTitle>
                    <CardDescription>Crie e gerencie suas mensagens rápidas para agilizar o atendimento.</CardDescription>
                </div>
                 <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>Novo Template</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[625px]">
                        <DialogHeader>
                            <DialogTitle>Novo Template</DialogTitle>
                            <DialogDescription>
                                Crie uma nova mensagem rápida para reutilizar nas suas conversas.
                            </DialogDescription>
                        </DialogHeader>
                        <TemplateForm onSave={handleCreateTemplate} isSaving={isSaving} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                {isLoadingTemplates ? (
                    <div className="flex justify-center items-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : templates && templates.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Título</TableHead>
                                <TableHead>Mensagem</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.map(template => (
                                <TableRow key={template.id}>
                                    <TableCell className="font-medium">{template.title}</TableCell>
                                    <TableCell className="text-muted-foreground max-w-sm truncate">{template.body}</TableCell>
                                    <TableCell><Badge variant="outline">{template.category || 'Geral'}</Badge></TableCell>
                                    <TableCell className="text-right">
                                       <AlertDialog>
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button variant="ghost" size="icon">
                                                <MoreHorizontal className="h-4 w-4" />
                                              </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                              <DropdownMenuItem disabled>Editar</DropdownMenuItem>
                                              <AlertDialogTrigger asChild>
                                                <DropdownMenuItem className="text-destructive">Apagar</DropdownMenuItem>
                                              </AlertDialogTrigger>
                                            </DropdownMenuContent>
                                          </DropdownMenu>
                                          <AlertDialogContent>
                                            <AlertDialogHeader>
                                              <AlertDialogTitle>Apagar "{template.title}"?</AlertDialogTitle>
                                              <AlertDialogDescription>
                                                Esta ação não pode ser desfeita. O template será removido permanentemente.
                                              </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                              <AlertDialogAction onClick={() => handleDeleteTemplate(template.id)} className="bg-destructive hover:bg-destructive/90">
                                                Sim, apagar
                                              </AlertDialogAction>
                                            </AlertDialogFooter>
                                          </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                     <div className="flex flex-col items-center justify-center h-40 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                        <BookText className="h-8 w-8 mb-2" />
                        <h3 className="font-semibold">Nenhum template encontrado</h3>
                        <p className="text-sm">Clique em "Novo Template" para criar sua primeira mensagem rápida.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}


function SortableStageItem({ stage, onDelete }: { stage: PipelineStage, onDelete: (id: string) => void }) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: stage.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div ref={setNodeRef} style={style} className="flex items-center p-2 bg-secondary rounded-md text-sm">
            <button {...attributes} {...listeners} className="cursor-grab mr-2 text-muted-foreground hover:text-foreground">
                <GripVertical className="h-5 w-5" />
            </button>
            <span className="flex-1">{stage.name}</span>
             <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6">
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Apagar etapa "{stage.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                           Leads nesta etapa não serão apagados, mas a etapa será removida. Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(stage.id)}>Sim, apagar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

function TagsAndStagesTab() {
    const { toast } = useToast();
    const { user } = useUser();
    const firestore = useFirestore();
    
    // Tags Logic
    const tagsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'tags'), orderBy('name', 'asc'));
    }, [firestore]);
    const { data: tags, isLoading: isLoadingTags } = useCollection<Tag>(tagsQuery);
    
    const [newTagName, setNewTagName] = useState('');
    const [newTagColor, setNewTagColor] = useState('bg-blue-500');
    const [isCreatingTag, setIsCreatingTag] = useState(false);

    const tagColors = [
        'bg-blue-500', 'bg-pink-500', 'bg-yellow-500', 'bg-green-500', 
        'bg-purple-500', 'bg-red-500', 'bg-indigo-500', 'bg-teal-500'
    ];

    const handleCreateTag = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTagName.trim() || !firestore) return;

        setIsCreatingTag(true);
        try {
            const tagsRef = collection(firestore, 'tags');
            await addDoc(tagsRef, { name: newTagName, color: newTagColor });
            setNewTagName('');
            toast({ title: 'Tag criada!', description: `A tag "${newTagName}" foi adicionada.` });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Erro ao criar tag', description: error.message });
        } finally {
            setIsCreatingTag(false);
        }
    }

    const handleDeleteTag = async (tagId: string) => {
        if (!firestore) return;
        try {
            await deleteDoc(doc(firestore, 'tags', tagId));
            toast({ title: 'Tag removida', description: 'A tag foi removida com sucesso.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Erro ao remover tag', description: error.message });
        }
    }

    // Stages Logic
    const stagesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, `users/${user.uid}/pipelineStages`), orderBy('order', 'asc'));
    }, [firestore, user]);
    const { data: stagesData, isLoading: isLoadingStages } = useCollection<PipelineStage>(stagesQuery);
    const [stages, setStages] = useState<PipelineStage[]>([]);
    const [newStageName, setNewStageName] = useState('');
    const [isCreatingStage, setIsCreatingStage] = useState(false);
    
    useEffect(() => {
        if(stagesData) {
            setStages(stagesData);
        }
    }, [stagesData]);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = stages.findIndex((s) => s.id === active.id);
            const newIndex = stages.findIndex((s) => s.id === over.id);
            const newOrder = arrayMove(stages, oldIndex, newIndex);
            setStages(newOrder);

            if(!firestore || !user) return;
            const batch = writeBatch(firestore);
            newOrder.forEach((stage, index) => {
                const stageRef = doc(firestore, `users/${user.uid}/pipelineStages`, stage.id);
                batch.update(stageRef, { order: index });
            });
            try {
                await batch.commit();
                toast({ title: 'Ordem das etapas salva!' });
            } catch (error: any) {
                toast({ variant: 'destructive', title: 'Erro ao salvar ordem', description: error.message });
                 if (stagesData) setStages(stagesData);
            }
        }
    };
    
    const handleCreateStage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newStageName.trim() || !firestore || !user) return;
        setIsCreatingStage(true);
        try {
            const stagesRef = collection(firestore, `users/${user.uid}/pipelineStages`);
            const newOrder = stages.length;
            await addDoc(stagesRef, { name: newStageName, order: newOrder });
            setNewStageName('');
            toast({ title: 'Etapa criada!', description: `A etapa "${newStageName}" foi adicionada ao funil.` });
        } catch (error: any) {
             toast({ variant: 'destructive', title: 'Erro ao criar etapa', description: error.message });
        } finally {
            setIsCreatingStage(false);
        }
    };

    const handleDeleteStage = async (stageId: string) => {
        if (!firestore || !user) return;
        try {
            await deleteDoc(doc(firestore, `users/${user.uid}/pipelineStages`, stageId));
            toast({ title: 'Etapa removida', description: 'A etapa foi removida do funil.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Erro ao remover etapa', description: error.message });
        }
    };

    const handleRestoreDefaultStages = async () => {
        if (!firestore || !user) return;

        const defaultStages = [
            { name: 'Novo', order: 0 },
            { name: 'Qualificação', order: 1 },
            { name: 'Negociação', order: 2 },
            { name: 'Ganho', order: 3 },
            { name: 'Perdido', order: 4 }
        ];

        try {
            const batch = writeBatch(firestore);
            const stagesRef = collection(firestore, `users/${user.uid}/pipelineStages`);

            // Opcional: apagar etapas existentes antes de restaurar
            // const snapshot = await getDocs(stagesRef);
            // snapshot.docs.forEach(doc => batch.delete(doc.ref));

            defaultStages.forEach(stage => {
                const stageDoc = doc(stagesRef);
                batch.set(stageDoc, stage);
            });

            await batch.commit();
            toast({ title: 'Etapas restauradas!', description: 'As etapas padrão do funil foram criadas com sucesso.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Erro ao restaurar', description: error.message });
        }
    };
    
    const stageIds = useMemo(() => stages.map(s => s.id), [stages]);

    return (
    <div className="grid md:grid-cols-2 gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Tags</CardTitle>
                <CardDescription>Gerencie as tags para organizar conversas e leads.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleCreateTag} className="flex items-start gap-2 mb-6">
                    <div className="flex-1 space-y-2">
                        <Label htmlFor="tagName" className="sr-only">Nome da Tag</Label>
                        <Input id="tagName" value={newTagName} onChange={e => setNewTagName(e.target.value)} placeholder="Nome da nova tag" required />
                         <div className="flex flex-wrap gap-2">
                            {tagColors.map(color => (
                                <button type="button" key={color} onClick={() => setNewTagColor(color)} className={`h-6 w-6 rounded-full ${color} transition-transform ${newTagColor === color ? 'ring-2 ring-offset-2 ring-primary' : 'hover:scale-110'}`} aria-label={`Select ${color}`}></button>
                            ))}
                        </div>
                    </div>
                    <Button type="submit" disabled={isCreatingTag}>
                        {isCreatingTag && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Criar
                    </Button>
                </form>

                {isLoadingTags ? <p>Carregando tags...</p> : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Tag</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {tags?.map(tag => (
                            <TableRow key={tag.id}>
                                <TableCell><TagBadge tag={tag} /></TableCell>
                                <TableCell className="text-right">
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Apagar tag "{tag.name}"?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Esta ação não pode ser desfeita. A tag será removida de todos os leads e conversas.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteTag(tag.id)}>Sim, apagar</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                )}
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Etapas do Funil</CardTitle>
                <CardDescription>Personalize as etapas do seu pipeline de vendas.</CardDescription>
              </div>
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm"><RefreshCw className="mr-2 h-4 w-4" />Restaurar padrão</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle>Restaurar etapas padrão?</AlertDialogTitle>
                          <AlertDialogDescription>
                              Isso irá ADICIONAR as 5 etapas padrão do sistema ao seu funil. As etapas existentes não serão apagadas. Deseja continuar?
                          </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={handleRestoreDefaultStages}>Sim, restaurar</AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleCreateStage} className="flex items-center gap-2 mb-6">
                     <Label htmlFor="stageName" className="sr-only">Nome da Etapa</Label>
                     <Input id="stageName" value={newStageName} onChange={e => setNewStageName(e.target.value)} placeholder="Nome da nova etapa" required />
                     <Button type="submit" disabled={isCreatingStage}>
                        {isCreatingStage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Adicionar
                     </Button>
                </form>

                 {isLoadingStages ? <p>Carregando etapas...</p> : stages.length > 0 ? (
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                        <SortableContext items={stageIds} strategy={verticalListSortingStrategy}>
                            <div className="space-y-2">
                                {stages.map(stage => <SortableStageItem key={stage.id} stage={stage} onDelete={handleDeleteStage} />)}
                            </div>
                        </SortableContext>
                    </DndContext>
                 ) : (
                    <div className="text-center text-muted-foreground border-2 border-dashed rounded-lg p-8">
                        <p>Nenhuma etapa do funil encontrada.</p>
                        <p className="text-sm">Use o botão acima para restaurar as etapas padrão.</p>
                    </div>
                 )}
            </CardContent>
        </Card>
    </div>
    )
}

function IntegrationsTab() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  
  const instanceCollectionQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/whatsappInstances`), limit(1));
  }, [firestore, user]);
  
  const { data: connectedInstances, isLoading: isLoadingInstances } = useCollection<WhatsappInstance>(instanceCollectionQuery);
  const connectedInstance = connectedInstances?.[0];

  const [instanceName, setInstanceName] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  type Screen = 'initial' | 'qr' | 'success';
  const [currentScreen, setCurrentScreen] = useState<Screen>('initial');

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);
  
  const finishConnection = useCallback(async (currentInstanceName: string) => {
    if (!user || !currentInstanceName) return;

    stopPolling();
    setIsConnecting(false);

    try {
        const result = await createWhatsappInstance({ userId: user.uid, instanceName: currentInstanceName });
        if (!result.success) {
            throw new Error(result.error || 'Falha ao salvar a instância no servidor.');
        }

        setQrCode(null);
        setCurrentScreen('success');
        toast({
            title: 'WhatsApp Conectado!',
            description: `A instância "${currentInstanceName}" foi configurada com sucesso.`,
        });

        setTimeout(() => {
            setIsDialogOpen(false);
            setCurrentScreen('initial');
        }, 2000);

    } catch (error: any) {
        console.error("Erro ao finalizar conexão:", error);
        setQrError(error.message);
        toast({ variant: 'destructive', title: 'Erro de Gravação', description: error.message });
    }
  }, [user, stopPolling, toast]);


  const startPolling = useCallback((currentInstanceName: string) => {
    if (!currentInstanceName || pollingIntervalRef.current) return;

    pollingIntervalRef.current = setInterval(async () => {
      console.log(`Polling de status do WhatsApp para: ${currentInstanceName}`);
      try {
        const statusResult = await getWhatsappInstanceStatus({ instanceName: currentInstanceName });
        
        if (statusResult.error) {
            console.warn("Erro no polling:", statusResult.error);
            // Don't stop polling on transient errors
            return;
        }
        
        const resultData = Array.isArray(statusResult) ? statusResult[0] : statusResult;
        const state = resultData?.instance?.state;

        console.log('Status recebido:', state);

        if (state === 'open') {
            await finishConnection(currentInstanceName);
        }
      } catch (e) {
          console.error("Erro crítico no polling:", e);
      }
    }, 10000);
  }, [finishConnection]);


  const fetchQrCode = useCallback(async () => {
    if (!instanceName) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Por favor, insira um nome para a instância.' });
      return;
    }

    setIsLoadingQr(true);
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
    setCurrentScreen('qr');
    
    // Pass instanceName directly to dependent functions
    const currentInstanceName = instanceName;
    
    try {
      const result = await getWhatsappConnectionQrCode({ instanceName: currentInstanceName });
      
      const errorMessage = result.error || result.errorMessage;
      if (errorMessage) {
        throw new Error(errorMessage);
      }
      
      const responseData = Array.isArray(result) ? result[0] : result;
      const currentState = responseData?.instance?.state || responseData?.instance?.status;

      if (currentState === 'open' || currentState === 'connected') {
        await finishConnection(currentInstanceName);
        return;
      }
      
      if (responseData?.qrcode?.base64) {
        setQrCode(responseData.qrcode.base64); 
        setIsConnecting(true);
        startPolling(currentInstanceName);
      } else {
        const errorDetail = `A resposta não continha um QR code. Resposta recebida: ${JSON.stringify(result)}`;
        throw new Error(errorDetail);
      }
    } catch (error: any) {
      console.error("Erro na busca do QR Code:", error);
      const errorMessage = error.message || 'Não foi possível conectar ao n8n.';
      setQrError(errorMessage);
      toast({ variant: 'destructive', title: 'Erro de Conexão', description: errorMessage });
    } finally {
      setIsLoadingQr(false);
    }
  }, [instanceName, toast, startPolling, finishConnection]);
  
  const handleInitialConnectClick = () => {
    setIsDialogOpen(true);
    setCurrentScreen('initial');
    setInstanceName('');
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
  };

  const handleDisconnectWhatsapp = async () => {
      if (!connectedInstance || !firestore || !user) return;

      const instanceDocRef = doc(firestore, `users/${user.uid}/whatsappInstances`, connectedInstance.id);
      try {
        await deleteDoc(instanceDocRef);
        // TODO: Adicionar chamada ao webhook n8n para desconectar a instância na Evolution API
        toast({
            title: 'WhatsApp Desconectado',
            description: `A instância "${connectedInstance.instanceName}" foi desconectada.`,
            variant: 'destructive'
        });
      } catch (error: any) {
        console.error("Erro ao desconectar:", error);
        toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível desconectar a instância.' });
      }
  }
  
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);
  
  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      stopPolling();
      setCurrentScreen('initial');
    }
  }

  const renderDialogContent = () => {
    switch (currentScreen) {
      case 'initial':
        return (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Conectar ao WhatsApp</AlertDialogTitle>
              <AlertDialogDescription>
                Digite um nome para sua instância. Use apenas letras, números e underscore (_).
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2 py-4">
              <Label htmlFor="instanceName">Nome da Instância</Label>
              <Input
                id="instanceName"
                value={instanceName}
                onChange={(e) => setInstanceName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                placeholder="Ex: minha_empresa_1"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <Button onClick={fetchQrCode} disabled={!instanceName}>Gerar QR Code</Button>
            </AlertDialogFooter>
          </>
        );
      case 'qr':
        return (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Escaneie o QR Code</AlertDialogTitle>
              <AlertDialogDescription>
                Abra o WhatsApp no seu celular, vá para Aparelhos Conectados e escaneie o código.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex justify-center items-center p-4 h-64 bg-secondary/50 rounded-md">
                {isLoadingQr && <Loader2 className="h-16 w-16 animate-spin text-primary" />}
                {qrCode && !isLoadingQr && (
                    <Image
                        src={qrCode}
                        alt="QR Code do WhatsApp"
                        width={256}
                        height={256}
                    />
                )}
                {qrError && !isLoadingQr && (
                    <div className="text-center text-destructive space-y-4">
                        <AlertCircle className="h-16 w-16 mx-auto" />
                        <div>
                            <p className="font-semibold">Erro de Conexão</p>
                            <p className="text-xs mt-2 text-muted-foreground break-words">{qrError}</p>
                        </div>
                        <Button onClick={fetchQrCode}>Tentar Novamente</Button>
                    </div>
                )}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              {isConnecting && !qrError && (
                <Button disabled>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Aguardando conexão...
                </Button>
              )}
            </AlertDialogFooter>
          </>
        );
        case 'success':
            return (
                <>
                <AlertDialogHeader>
                    <div className="flex flex-col items-center justify-center text-center py-8">
                        <CheckCircle className="h-20 w-20 text-green-500 mb-4" />
                        <AlertDialogTitle>Tudo Certo!</AlertDialogTitle>
                        <AlertDialogDescription>
                            Sua integração com o WhatsApp está ativa.
                        </AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                </>
            );
    }
  };

    return (
    <Card>
      <CardHeader>
        <CardTitle>Integrações</CardTitle>
        <CardDescription>Conecte o CRM com outras ferramentas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">Meta (Facebook & Instagram)</h3>
                <p className="text-sm text-muted-foreground">Integre com o Lead Ads e DMs.</p>
            </div>
            <Switch defaultChecked />
        </div>
         <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">WhatsApp Business API (via n8n)</h3>
                <p className="text-sm text-muted-foreground">
                    {isLoadingInstances ? 'Verificando conexão...' : connectedInstance ? `Conectado como "${connectedInstance.instanceName}"` : 'Nenhuma conta conectada.'}
                </p>
            </div>
            {connectedInstance ? (
                 <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">Desconectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                        <AlertDialogDescription>Isto irá desconectar a sua instância do WhatsApp. Você precisará escanear o QR Code novamente para reconectar.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDisconnectWhatsapp}>Sim, desconectar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            ) : (
                <AlertDialog open={isDialogOpen} onOpenChange={handleDialogChange}>
                  <AlertDialogTrigger asChild>
                    <Button onClick={handleInitialConnectClick}>Conectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    {renderDialogContent()}
                  </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
         <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">Stape.io</h3>
                <p className="text-sm text-muted-foreground">Envie eventos para o server-side GTM.</p>
            </div>
            <Switch />
        </div>
      </CardContent>
    </Card>
  )
}

export default function SettingsPage() {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, isClient, router]);

  if (!isClient || isAuthLoading || !user) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <Tabs defaultValue="templates" className="w-full">
          <TabsList>
            <TabsTrigger value="general">Geral</TabsTrigger>
            <TabsTrigger value="users">Equipe</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="tags">Tags e Etapas</TabsTrigger>
            <TabsTrigger value="integrations">Integrações</TabsTrigger>
          </TabsList>
          <TabsContent value="general" className="mt-6">
            <GeneralTab />
          </TabsContent>
          <TabsContent value="users" className="mt-6">
            <UsersTab />
          </TabsContent>
          <TabsContent value="templates" className="mt-6">
            <TemplatesTab />
          </TabsContent>
          <TabsContent value="tags" className="mt-6">
            <TagsAndStagesTab />
          </TabsContent>
          <TabsContent value="integrations" className="mt-6">
            <IntegrationsTab />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
