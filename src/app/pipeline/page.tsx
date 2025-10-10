'use client';
import AppLayout from '@/components/app/app-layout';
import KanbanBoard from '@/components/app/kanban-board';
import { Button } from '@/components/ui/button';
import { leads as initialLeads, pipelineStages } from '@/lib/mock-data';
import { useState } from 'react';
import type { Lead } from '@/lib/types';
import NewLeadDialog from '@/components/app/new-lead-dialog';

export default function PipelinePage() {
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [leads, setLeads] = useState<Lead[]>(initialLeads);

  const handleAddLead = (newLead: Lead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
  };

  const handleUpdateLeads = (updatedLeads: Lead[]) => {
    setLeads(updatedLeads);
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Pipeline de Vendas</h1>
          <Button onClick={() => setIsNewLeadOpen(true)}>Novo Lead</Button>
        </div>
        <div className="flex-1 overflow-x-auto">
          <KanbanBoard stages={pipelineStages} leads={leads} onLeadsChange={handleUpdateLeads} />
        </div>
      </div>
      <NewLeadDialog isOpen={isNewLeadOpen} onOpenChange={setIsNewLeadOpen} onAddLead={handleAddLead} />
    </AppLayout>
  );
}
