'use client';
import { useMemo } from 'react';
import type { Lead } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface KanbanBoardProps {
  stages: string[];
  leads: Lead[];
  onLeadStageChange: (leadId: string, newStage: string) => void;
  onLeadDoubleClick: (lead: Lead) => void;
}

function LeadCard({ lead, onDoubleClick }: { lead: Lead, onDoubleClick: (lead: Lead) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useDraggable({
    id: lead.id,
    data: { lead },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onDoubleClick={() => onDoubleClick(lead)}
      className="mb-4 bg-card/80 hover:bg-card touch-none cursor-grab active:cursor-grabbing"
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className="w-8 h-8">
             <AvatarImage src={lead.owner.avatarUrl} />
            <AvatarFallback>{lead.name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-semibold">{lead.name}</p>
            <p className="text-sm text-muted-foreground">R$ {lead.value.toLocaleString('pt-BR')}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Último contato: {formatDistanceToNow(new Date(lead.lastContactISO), { addSuffix: true, locale: ptBR })}
        </p>
      </CardContent>
    </Card>
  );
}

function KanbanColumn({
  stage,
  leads,
  totalValue,
  onLeadDoubleClick,
}: {
  stage: string;
  leads: Lead[];
  totalValue: number;
  onLeadDoubleClick: (lead: Lead) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <div className={cn("w-80 flex-shrink-0 flex flex-col", {
      'bg-accent/10 rounded-lg': isOver,
    })}>
      <div className="p-2 mb-4 rounded-lg bg-card">
        <h2 className="font-semibold">{stage} ({leads.length})</h2>
        <p className="text-sm text-muted-foreground">R$ {totalValue.toLocaleString('pt-BR')}</p>
      </div>
      <div ref={setNodeRef} className="flex-1 overflow-y-auto pr-2 -mr-2">
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} onDoubleClick={onLeadDoubleClick} />
        ))}
        {leads.length === 0 && (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground border-2 border-dashed rounded-lg">
            Arraste um lead para cá
          </div>
        )}
      </div>
    </div>
  );
}

export default function KanbanBoard({ stages, leads, onLeadStageChange, onLeadDoubleClick }: KanbanBoardProps) {
  const { toast } = useToast();

  const leadsByStage = useMemo(() => {
    return stages.reduce((acc, stage) => {
      acc[stage] = leads.filter((lead) => lead.stage === stage);
      return acc;
    }, {} as Record<string, Lead[]>);
  }, [leads, stages]);

  const totalValueByStage = useMemo(() => {
    return stages.reduce((acc, stage) => {
      acc[stage] = leadsByStage[stage].reduce((sum, lead) => sum + lead.value, 0);
      return acc;
    }, {} as Record<string, number>);
  }, [leadsByStage, stages]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const activeLeadId = active.id as string;
      const newStage = over.id as string;
      
      const leadToMove = leads.find(l => l.id === activeLeadId);

      if (leadToMove && leadToMove.stage !== newStage) {
        onLeadStageChange(activeLeadId, newStage);
        toast({
          title: 'Lead movido!',
          description: `${leadToMove.name} foi movido para a etapa "${newStage}".`,
        });
      }
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex gap-6 h-full min-w-max">
        {stages.map((stage) => (
          <KanbanColumn
            key={stage}
            stage={stage}
            leads={leadsByStage[stage] || []}
            totalValue={totalValueByStage[stage] || 0}
            onLeadDoubleClick={onLeadDoubleClick}
          />
        ))}
      </div>
    </DndContext>
  );
}
