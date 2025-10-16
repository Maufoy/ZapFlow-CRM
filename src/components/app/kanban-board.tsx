'use client';
import { useMemo } from 'react';
import type { Lead, Tag } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Phone, MoreHorizontal, Clock, Mail } from 'lucide-react';
import TagBadge from './tag-badge';
import { Badge } from '../ui/badge';
import { formatDistanceToNow, differenceInMinutes, differenceInHours, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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

function formatRelativeTime(isoDate: string) {
    const date = new Date(isoDate);
    const now = new Date();
    const minutes = differenceInMinutes(now, date);
    const hours = differenceInHours(now, date);
    const days = differenceInDays(now, date);

    if (minutes < 60) {
        return `${minutes}m`;
    }
    if (hours < 24) {
        return `${hours}h`;
    }
    if (days < 7) {
        return `${days}d`;
    }
    return formatDistanceToNow(date, { locale: ptBR, addSuffix: false });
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
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="col-span-3">
              <div className="flex flex-wrap gap-1 mb-1">
                  {lead.tags.slice(0, 2).map((tag: Tag) => (
                      <TagBadge key={tag.id} tag={tag} className="text-xs px-1.5 py-0.5" />
                  ))}
                   {lead.origin === 'WhatsApp' && <Badge variant="secondary" className="text-xs px-1.5 py-0.5 bg-green-100 text-green-800 border-transparent">WhatsApp</Badge>}
              </div>
              <p className="font-semibold text-sm truncate">{lead.name}</p>
          </div>
          
          <div className="col-span-1 text-right">
              <Avatar className="w-8 h-8 ml-auto rounded-md">
                  <AvatarImage src={lead.owner.avatarUrl} />
                  <AvatarFallback className="rounded-md">{lead.owner.name[0]}</AvatarFallback>
              </Avatar>
              <p className="font-semibold text-xs text-foreground mt-1">R$ {lead.value.toLocaleString('pt-BR')}</p>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
             <div className="flex items-center gap-3">
                 <Avatar className="w-6 h-6 rounded-full">
                    <AvatarImage src={`https://picsum.photos/seed/${lead.id}/24/24`} />
                    <AvatarFallback>{lead.name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 cursor-pointer hover:text-primary" />
                  <MessageSquare className="h-4 w-4 cursor-pointer hover:text-primary" />
                  <Mail className="h-4 w-4 cursor-pointer hover:text-primary" />
                </div>
             </div>
             <div className="flex items-center gap-2">
                <Clock className="h-3 w-3" />
                <span>{formatRelativeTime(lead.lastContactISO)}</span>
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
    <div className={cn("w-72 flex-shrink-0 bg-primary/5 rounded-lg")}>
      <div className="flex items-start justify-between p-4">
        <div>
            <h2 className="font-semibold text-base">{stage}</h2>
            <p className="text-sm font-medium text-muted-foreground">R$ {totalValue.toLocaleString('pt-BR')}</p>
        </div>
        <Badge variant="secondary" className="font-semibold">{leads.length}</Badge>
      </div>
      <div 
        ref={setNodeRef} 
        className={cn(
          "flex-1 rounded-b-lg p-2 transition-colors h-full", 
          isOver ? 'bg-primary/10' : ''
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
