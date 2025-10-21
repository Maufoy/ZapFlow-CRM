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
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Template } from '@/lib/types';
import { useMemo } from 'react';


interface TemplatesListProps {
  onEditTemplate: (template: Template) => void;
}

export function TemplatesList({ onEditTemplate }: TemplatesListProps) {
    const firestore = useFirestore();
    const { user } = useUser();

    const templatesQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        // Consulta segura que filtra por utilizador
        return query(
          collection(firestore, 'templates'), 
          where('userId', '==', user.uid)
        );
    }, [firestore, user?.uid]);

    const { data: templates, error, isLoading } = useCollection<Template>(templatesQuery);
    
    // A ordenação é feita no cliente para evitar a necessidade de um índice composto no Firestore
    const sortedTemplates = useMemo(() => {
        if (!templates) return [];
        return [...templates].sort((a, b) => a.title.localeCompare(b.title));
    }, [templates]);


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
                <p className="text-sm">Clique em "Novo Template" ou "Restaurar padrão" para começar.</p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Título</TableHead>
                    <TableHead>Atalho</TableHead>
                    <TableHead>Mensagem</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {sortedTemplates.map(template => (
                    <TemplateRow key={template.id} template={template} onEdit={onEditTemplate} />
                ))}
            </TableBody>
        </Table>
    )
}
