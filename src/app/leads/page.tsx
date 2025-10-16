'use client';
import { useState, useMemo, useEffect } from 'react';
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
import { Search, Filter, ChevronDown, UserPlus, Tag, ChevronsRight } from 'lucide-react';
import SlaBadge from '@/components/app/sla-badge';
import TagBadge from '@/components/app/tag-badge';
import { formatDistanceToNow, differenceInMinutes, differenceInHours, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import NewLeadDialog from '@/components/app/new-lead-dialog';
import type { Lead, Conversation } from '@/lib/types';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, addDoc, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import LeadDrawer from '@/components/app/lead-drawer';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';


function LeadsSkeleton() {
    return (
        <div className="border rounded-lg">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead className="hidden sm:table-cell">Telefone</TableHead>
                        <TableHead>Último contato</TableHead>
                        <TableHead>Etapa</TableHead>
                        <TableHead className="hidden lg:table-cell">Responsável</TableHead>
                        <TableHead className="hidden lg:table-cell">Origem</TableHead>
                        <TableHead>Tags</TableHead>
                        <TableHead>SLA</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {[...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                            <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-16" /></TableCell>
                            <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                            <TableCell><Skeleton className="h-3 w-3 rounded-full" /></TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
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
    return formatDistanceToNow(date, { locale: ptBR, addSuffix: true });
}

export default function LeadsPage() {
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
  
  const handleRowClick = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDrawerOpen(true);
  }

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
        toast({
          title: 'Lead criado!',
          description: `${newConversationData.contact.name} foi adicionado à sua lista de leads.`,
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

  if (!isClient || isAuthLoading || isConversationsLoading || !user) {
      return (
          <AppLayout>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0">
                    <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
                    <div className="flex items-center space-x-2">
                        <Button>Novo Lead</Button>
                    </div>
                </div>
                 <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Buscar por nome ou telefone..." className="pl-8" />
                    </div>
                    <Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filtros salvos</Button>
                </div>
                <LeadsSkeleton />
            </div>
          </AppLayout>
      )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0">
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <div className="flex items-center space-x-2">
            <Button onClick={() => setIsNewLeadOpen(true)}>Novo Lead</Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar por nome ou telefone..." className="pl-8" />
            </div>
            <Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filtros salvos</Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Ações em massa <ChevronDown className="ml-2 h-4 w-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem><UserPlus className="mr-2 h-4 w-4" /> Atribuir responsável</DropdownMenuItem>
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
                <TableHead className="hidden lg:table-cell">Responsável</TableHead>
                <TableHead className="hidden lg:table-cell">Origem</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>SLA</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id} onDoubleClick={() => handleRowClick(lead)} className="cursor-pointer">
                  <TableCell className="font-medium">{lead.name}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{lead.phone}</TableCell>
                  <TableCell className="text-muted-foreground">{formatRelativeTime(lead.lastContactISO)}</TableCell>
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
