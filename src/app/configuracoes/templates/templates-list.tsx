'use client';

import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { BookText, Loader2 } from 'lucide-react';
import { TemplateRow } from './template-row';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Template } from '@/lib/types';
import { useMemo } from 'react';


// This is now a Client Component
export function TemplatesList({ userId }: { userId: string }) {
    const firestore = useFirestore();

    const templatesQuery = useMemoFirebase(() => {
        if (!firestore || !userId) return null;
        // Consulta segura que filtra por utilizador e ordena
        return query(
          collection(firestore, 'templates'), 
          where('userId', '==', userId),
          orderBy('title', 'asc')
        );
    }, [firestore, userId]);

    const { data: templates, error, isLoading } = useCollection<Template>(templatesQuery);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }
    
    if (error) {
       return <p className="text-destructive text-center p-4">Erro ao carregar templates: {error.message}</p>
    }

    if (!templates || templates.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-40 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                <BookText className="h-8 w-8 mb-2" />
                <h3 className="font-semibold">Nenhum template encontrado</h3>
                <p className="text-sm">Clique em "Novo Template" para criar sua primeira mensagem rápida.</p>
            </div>
        );
    }
    
    // A ordenação já é feita pela consulta do Firestore, mas como boa prática, podemos garantir no cliente
    const sortedTemplates = useMemo(() => {
        if (!templates) return [];
        return [...templates].sort((a, b) => a.title.localeCompare(b.title));
    }, [templates]);

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Título</TableHead>
                    <TableHead>Mensagem</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {sortedTemplates.map(template => (
                    <TemplateRow key={template.id} template={template} />
                ))}
            </TableBody>
        </Table>
    )
}
