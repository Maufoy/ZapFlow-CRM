'use client';
import AppLayout from '@/components/app/app-layout';
import KanbanBoard from '@/components/app/kanban-board';
import { Button } from '@/components/ui/button';
import { useState, useMemo, useEffect } from 'react';
import type { Lead, Conversation, PipelineStage } from '@/lib/types';
import NewLeadDialog from '@/components/app/new-lead-dialog';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, updateDoc, doc, addDoc, orderBy, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import LeadDrawer from '@/components/app/lead-drawer';
import { Search, Filter, ChevronDown, UserPlus, Tag, ChevronsRight } from 'lucide-react';
import { Input } from '@/components/ui/input';

function PipelineSkeleton() {
    return (
        <div className="flex gap-4 h-full min-w-max">
            {[...Array(5)].map((_, index) => (
                <div key={index} className="w-72 flex-shrink-0 flex flex-col">
                    <div className="p-2 mb-4 rounded-lg">
                        <Skeleton className="h-6 w-3/4 mb-1" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                    <div className="flex-1 space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="p-3 rounded-lg border bg-card shadow-sm">
                                <div className="flex items-start justify-between">
                                  <div className="space-y-1">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-16" />
                                  </div>
                                  <Skeleton className="h-8 w-8 rounded-full" />
                                </div>
                                <div className="flex items-center justify-between mt-3">
                                   <Skeleton className="h-4 w-12" />
                                   <Skeleton className="h-4 w-20" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}


export default function PipelinePage() {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  const stagesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, `users/${user.uid}/pipelineStages`), orderBy('order', 'asc'));
  }, [firestore, user]);
  const { data: stages, isLoading: isLoadingStages } = useCollection<PipelineStage>(stagesQuery);

  const conversationsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`), orderBy('lastContactISO', 'desc'));
  }, [firestore, user]);

  const { data: conversations, isLoading: isConversationsLoading } = useCollection<Conversation>(conversationsQuery);

  useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, isClient, router]);
  
  const leads: Lead[] = useMemo(() => {
    if (!conversations) return [];
    return conversations.map(c => ({
      id: c.id,
      name: c.contact.name,
      phone: c.contact.phone,
      email: c.contact.email || '',
      stage: c.stage,
      owner: c.owner,
      value: c.value || 0,
      origin: c.origin,
      utms: { source: '', medium: '', campaign: '' }, // TODO
      tags: c.tags,
      lastContactISO: c.lastContactISO,
      slaStatus: c.slaStatus,
    }));
  }, [conversations]);

  const handleUpdateLeadStage = async (leadId: string, newStage: string) => {
    if (!user || !firestore) return;
    const conversationRef = doc(firestore, `users/${user.uid}/conversations/${leadId}`);
    try {
      await updateDoc(conversationRef, { 
        stage: newStage,
        lastContactISO: new Date().toISOString(),
       });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao mover Lead',
        description: 'Não foi possível atualizar a etapa do lead.',
      });
      console.error("Error updating lead stage:", error);
    }
  };
  
  const handleAddLead = async (newConversationData: Omit<Conversation, 'id' | 'lastContactISO' | 'slaStatus' | 'unreadCount' | 'status'>) => {
    if (!user || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Erro',
            description: 'Você precisa estar logado para criar um lead.',
        });
        return;
    }
    const conversationsRef = collection(firestore, `users/${user.uid}/conversations`);
    try {
        await addDoc(conversationsRef, {
            ...newConversationData,
            lastContactISO: new Date().toISOString(),
            slaStatus: 'verde',
            unreadCount: 0,
            status: 'novo',
        });
    } catch (error) {
        console.error("Error creating new lead: ", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao criar lead',
            description: 'Não foi possível salvar o novo lead no banco de dados.',
        });
    }
  };

  const handleLeadDoubleClick = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDrawerOpen(true);
  }

  const isLoading = !isClient || isAuthLoading || isConversationsLoading || isLoadingStages;

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Negócios</h1>
            {!isLoading && <p className="text-muted-foreground">{leads.length} oportunidades de negócios</p>}
          </div>
          <Button onClick={() => setIsNewLeadOpen(true)}>Novo Negócio</Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar..." className="pl-8" />
            </div>
            <Button variant="ghost" className="font-semibold">Data de criação <ChevronDown className="ml-2 h-4 w-4" /></Button>
            <Button variant="ghost" className="font-semibold">Campos <ChevronDown className="ml-2 h-4 w-4" /></Button>
            <Button variant="ghost" className="font-semibold">Tags <ChevronDown className="ml-2 h-4 w-4" /></Button>
            <Button variant="ghost" className="font-semibold">Dono <ChevronDown className="ml-2 h-4 w-4" /></Button>
            <Button variant="ghost" className="font-semibold">Status <ChevronDown className="ml-2 h-4 w-4" /></Button>
            <Button variant="ghost" className="font-semibold"><Filter className="mr-2 h-4 w-4" /> Mais filtros</Button>
        </div>

        <div className="flex-1 overflow-x-auto -mx-8 px-8">
            {isLoading ? (
                <PipelineSkeleton />
            ) : (
                stages && stages.length > 0 && (
                    <KanbanBoard 
                        stages={stages.map(s => s.name)} 
                        leads={leads} 
                        onLeadStageChange={handleUpdateLeadStage}
                        onLeadDoubleClick={handleLeadDoubleClick}
                    />
                )
            )}
             {!isLoading && (!stages || stages.length === 0) && (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-4">
                <p>Nenhuma etapa de pipeline encontrada.</p>
                <p className="text-sm">Vá para Configurações -> Tags e Etapas para restaurar as etapas padrão.</p>
              </div>
            )}
        </div>
      </div>
      <NewLeadDialog isOpen={isNewLeadOpen} onOpenChange={setIsNewLeadOpen} onAddLead={handleAddLead} />
      {selectedLead && (
          <LeadDrawer
            lead={selectedLead}
            isOpen={isDrawerOpen}
            onOpenChange={setIsDrawerOpen}
          />
        )}
    </AppLayout>
  );
}
