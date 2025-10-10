import AppLayout from '@/components/app/app-layout';
import KanbanBoard from '@/components/app/kanban-board';
import { Button } from '@/components/ui/button';
import { leads, pipelineStages } from '@/lib/mock-data';

export default function PipelinePage() {
  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Pipeline de Vendas</h1>
          <Button>Novo Lead</Button>
        </div>
        <div className="flex-1 overflow-x-auto">
          <KanbanBoard stages={pipelineStages} leads={leads} />
        </div>
      </div>
    </AppLayout>
  );
}
