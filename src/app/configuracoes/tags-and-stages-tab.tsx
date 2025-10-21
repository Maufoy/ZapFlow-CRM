'use client';
import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, GripVertical, RefreshCw, Loader2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, deleteDoc, query, where, getDocs, updateDoc, orderBy, writeBatch } from 'firebase/firestore';
import type { Tag, PipelineStage } from '@/lib/types';
import TagBadge from '@/components/app/tag-badge';
import { useToast } from '@/hooks/use-toast';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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

export function TagsAndStagesTab({ userId }: { userId: string }) {
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isRestoring, setIsRestoring] = useState(false);
    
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
        if (!firestore || !userId) return null;
        return query(collection(firestore, `users/${userId}/pipelineStages`), orderBy('order', 'asc'));
    }, [firestore, userId]);

    const { data: stagesData, isLoading: isLoadingStages, error: stagesError } = useCollection<PipelineStage>(stagesQuery);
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

            if(!firestore || !userId) return;
            const batch = writeBatch(firestore);
            newOrder.forEach((stage, index) => {
                const stageRef = doc(firestore, `users/${userId}/pipelineStages`, stage.id);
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
        if (!newStageName.trim() || !firestore || !userId) return;
        setIsCreatingStage(true);
        try {
            const stagesRef = collection(firestore, `users/${userId}/pipelineStages`);
            const newOrder = stages.length;
            await addDoc(stagesRef, { name: newStageName, order: newOrder, userId: userId });
            setNewStageName('');
            toast({ title: 'Etapa criada!', description: `A etapa "${newStageName}" foi adicionada ao funil.` });
        } catch (error: any) {
             toast({ variant: 'destructive', title: 'Erro ao criar etapa', description: error.message });
        } finally {
            setIsCreatingStage(false);
        }
    };

    const handleDeleteStage = async (stageId: string) => {
        if (!firestore || !userId) return;
        try {
            await deleteDoc(doc(firestore, `users/${userId}/pipelineStages`, stageId));
            toast({ title: 'Etapa removida', description: 'A etapa foi removida do funil.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Erro ao remover etapa', description: error.message });
        }
    };

    const handleRestoreDefaultStages = async () => {
        if (!firestore || !userId) {
            toast({ variant: 'destructive', title: 'Erro', description: 'Utilizador ou base de dados indisponível.' });
            return;
        }

        setIsRestoring(true);

        const defaultStages = [
            { name: 'Novo', order: 0 },
            { name: 'Qualificação', order: 1 },
            { name: 'Negociação', order: 2 },
            { name: 'Ganho', order: 3 },
            { name: 'Perdido', order: 4 }
        ];

        try {
            const batch = writeBatch(firestore);
            const stagesRef = collection(firestore, `users/${userId}/pipelineStages`);
            
            const snapshot = await getDocs(stagesRef);
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            
            defaultStages.forEach(stage => {
                const stageDoc = doc(stagesRef);
                batch.set(stageDoc, { ...stage, userId });
            });

            await batch.commit();
            toast({ title: 'Etapas restauradas!', description: 'As etapas padrão do funil foram recriadas.' });
        } catch (error: any) {
            console.error("Error restoring default stages:", error);
            toast({ variant: 'destructive', title: 'Erro ao restaurar', description: error.message || 'Ocorreu um erro desconhecido.' });
        } finally {
            setIsRestoring(false);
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
                      <Button variant="outline" size="sm" disabled={isRestoring}>
                        {isRestoring && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Restaurar padrão
                      </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle>Restaurar etapas padrão?</AlertDialogTitle>
                          <AlertDialogDescription>
                              Isso irá apagar todas as etapas atuais e substituí-las pelas 5 etapas padrão do sistema. Deseja continuar?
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

                 {isLoadingStages ? <p>Carregando etapas...</p> : stagesError ? <p className='text-destructive'>Erro: {stagesError.message}</p> : stages.length > 0 ? (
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
