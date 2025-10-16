'use client';
import AppLayout from '@/components/app/app-layout';
import KanbanBoard from '@/components/app/kanban-board';
import { Button } from '@/components/ui/button';
import { useState, useMemo, useEffect } from 'react';
import type { Lead, Conversation, PipelineStage } from '@/lib/types';
import NewLeadDialog from '@/components/app/new-lead-dialog';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, updateDoc, doc, addDoc, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import LeadDrawer from '@/components/app/lead-drawer';

function PipelineSkeleton() {
    return (
        <div className="flex gap-6 h-full min-w-max">
            {[...Array(5)].map((_, index) => (
                <div key={index} className="w-80 flex-shrink-0 flex flex-col">
                    <div className="p-2 mb-4 rounded-lg">
                        <Skeleton className="h-6 w-3/4 mb-1" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                    <div className="flex-1 space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="p-4 rounded-lg border bg-card">
                                <div className="flex items-start gap-3">
                                    <Skeleton className="w-8 h-8 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-4 w-1/2" />
                                    </div>
                                </div>
                                <Skeleton className="h-3 w-full mt-2" />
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
    if (!firestore) return null;
    return query(collection(firestore, 'pipelineStages'), orderBy('order', 'asc'));
  }, [firestore]);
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

  if (!isClient || isAuthLoading || isConversationsLoading || isLoadingStages || !user) {
     return (
       <AppLayout>
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold tracking-tight">Pipeline de Vendas</h1>
            <Button>Novo Lead</Button>
          </div>
          <div className="flex-1 overflow-x-auto">
            <PipelineSkeleton />
          </div>
       </AppLayout>
     )
  }


  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Pipeline de Vendas</h1>
          <Button onClick={() => setIsNewLeadOpen(true)}>Novo Lead</Button>
        </div>
        <div className="flex-1 overflow-x-auto">
          <KanbanBoard 
            stages={stages?.map(s => s.name) || []} 
            leads={leads} 
            onLeadStageChange={handleUpdateLeadStage}
            onLeadDoubleClick={handleLeadDoubleClick}
          />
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
