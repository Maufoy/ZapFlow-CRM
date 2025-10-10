'use client';
import { useState } from 'react';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { leads as initialLeads } from '@/lib/mock-data';
import { Search, Filter, ChevronDown, UserPlus, Tag, ChevronsRight } from 'lucide-react';
import SlaBadge from '@/components/app/sla-badge';
import TagBadge from '@/components/app/tag-badge';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import NewLeadDialog from '@/components/app/new-lead-dialog';
import type { Lead } from '@/lib/types';

export default function LeadsPage() {
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [leads, setLeads] = useState<Lead[]>(initialLeads);

  const handleAddLead = (newLead: Lead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0">
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <div className="flex items-center space-x-2">
            <Button onClick={() => setIsNewLeadOpen(true)}>Novo Lead</Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar por nome ou telefone..." className="pl-8" />
            </div>
            <Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filtros salvos</Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Ações em massa <ChevronDown className="ml-2 h-4 w-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem><UserPlus className="mr-2 h-4 w-4" /> Atribuir dono</DropdownMenuItem>
                <DropdownMenuItem><Tag className="mr-2 h-4 w-4" /> Aplicar tag</DropdownMenuItem>
                <DropdownMenuItem><ChevronsRight className="mr-2 h-4 w-4" /> Mover de etapa</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden sm:table-cell">Telefone</TableHead>
                <TableHead>Último contato</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead className="hidden lg:table-cell">Dono</TableHead>
                <TableHead className="hidden lg:table-cell">Origem</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>SLA</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">{lead.name}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{lead.phone}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDistanceToNow(new Date(lead.lastContactISO), { addSuffix: true, locale: ptBR })}</TableCell>
                  <TableCell>{lead.stage}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">{lead.owner.name}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">{lead.origin}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                        {lead.tags.slice(0, 1).map(tag => <TagBadge key={tag.id} tag={tag} />)}
                        {lead.tags.length > 1 && <Badge variant="secondary">+{lead.tags.length - 1}</Badge>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <SlaBadge status={lead.slaStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <NewLeadDialog isOpen={isNewLeadOpen} onOpenChange={setIsNewLeadOpen} onAddLead={handleAddLead} />
    </AppLayout>
  );
}
