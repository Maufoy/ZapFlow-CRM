'use client';
import { useState, useMemo } from 'react';
import type { Lead, PipelineStage } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface KanbanBoardProps {
  stages: PipelineStage[];
  leads: Lead[];
}

function LeadCard({ lead }: { lead: Lead }) {
  return (
    <Card className="mb-4 bg-card/80 hover:bg-card cursor-grab active:cursor-grabbing">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
            <Avatar className="w-8 h-8">
                <AvatarImage src={`https://picsum.photos/seed/${lead.id}/32/32`} />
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

export default function KanbanBoard({ stages, leads: initialLeads }: KanbanBoardProps) {
  const [leads, setLeads] = useState(initialLeads);

  const leadsByStage = useMemo(() => {
    return stages.reduce((acc, stage) => {
      acc[stage] = leads.filter((lead) => lead.stage === stage);
      return acc;
    }, {} as Record<PipelineStage, Lead[]>);
  }, [leads, stages]);

  const totalValueByStage = useMemo(() => {
    return stages.reduce((acc, stage) => {
      acc[stage] = leadsByStage[stage].reduce((sum, lead) => sum + lead.value, 0);
      return acc;
    }, {} as Record<PipelineStage, number>);
  }, [leadsByStage, stages]);

  return (
    <div className="flex gap-6 h-full min-w-max">
      {stages.map((stage) => (
        <div key={stage} className="w-80 flex-shrink-0 flex flex-col">
          <div className="p-2 mb-4 rounded-lg bg-card">
            <h2 className="font-semibold">{stage} ({leadsByStage[stage].length})</h2>
            <p className="text-sm text-muted-foreground">R$ {totalValueByStage[stage].toLocaleString('pt-BR')}</p>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 -mr-2">
            {leadsByStage[stage].map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
             {leadsByStage[stage].length === 0 && (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                    Nenhum lead nesta etapa
                </div>
             )}
          </div>
        </div>
      ))}
    </div>
  );
}
