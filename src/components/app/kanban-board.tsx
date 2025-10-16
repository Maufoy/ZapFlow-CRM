'use client';
import { useMemo } from 'react';
import type { Lead, Tag } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Phone, MoreHorizontal, Clock } from 'lucide-react';
import TagBadge from './tag-badge';

interface KanbanBoardProps {
  stages: string[];
  leads: Lead[];
  onLeadStageChange: (leadId: string, newStage: string) => void;
  onLeadDoubleClick: (lead: Lead) => void;
}

const LeadOriginIcon = ({ origin }: { origin: string }) => {
    if (origin.toLowerCase().includes('whatsapp')) {
        return <MessageSquare className="h-3 w-3 text-green-500" />;
    }
    return <MessageSquare className="h-3 w-3 text-gray-400" />;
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
      className="mb-3 bg-card hover:bg-card/90 touch-none cursor-grab active:cursor-grabbing shadow-sm border"
    >
      <CardContent className="p-3">
        <div className="flex items-start justify-between mb-2">
            <div className="flex-1 pr-2">
                <p className="font-semibold text-sm truncate">{lead.name}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                    {lead.tags.slice(0, 2).map((tag: Tag) => (
                        <TagBadge key={tag.id} tag={tag} className="text-xs px-1.5 py-0.5" />
                    ))}
                </div>
            </div>
            <Avatar className="w-8 h-8">
                <AvatarImage src={lead.owner.avatarUrl} />
                <AvatarFallback>{lead.name[0]}</AvatarFallback>
            </Avatar>
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
            <p className="font-semibold text-sm text-foreground">R$ {lead.value.toLocaleString('pt-BR')}</p>
             <div className="flex items-center gap-2">
                <LeadOriginIcon origin={lead.origin} />
                <Phone className="h-3 w-3" />
                <MoreHorizontal className="h-4 w-4" />
             </div>
        </div>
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
    <div className={cn("w-72 flex-shrink-0")}>
      <div className="flex items-center justify-between px-2 pb-3">
        <div>
            <h2 className="font-semibold text-sm inline-flex items-center">{stage} <span className="text-muted-foreground font-normal ml-2">{leads.length}</span></h2>
            <p className="text-xs text-muted-foreground">R$ {totalValue.toLocaleString('pt-BR')}</p>
        </div>
      </div>
      <div 
        ref={setNodeRef} 
        className={cn(
          "flex-1 rounded-lg p-1 transition-colors min-h-[300px]", 
          isOver ? 'bg-primary/10' : 'bg-muted/50'
        )}
       >
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} onDoubleClick={onLeadDoubleClick} />
        ))}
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
      <div className="flex gap-4 h-full min-w-max pb-4">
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
