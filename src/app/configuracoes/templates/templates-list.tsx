import { getTemplates } from './actions';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { BookText } from 'lucide-react';
import { Template } from '@/lib/types';
import { TemplateRow } from './template-row';


export async function TemplatesList({ userId }: { userId: string }) {
    const { templates, error } = await getTemplates({ userId });
    
    if (error) {
       return <p className="text-destructive text-center p-4">Erro ao carregar templates: {error}</p>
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
                {templates.map(template => (
                    // We need a client component to handle the user interaction
                    // but the parent is a server component.
                    <TemplateRow key={template.id} template={template} userId={userId} />
                ))}
            </TableBody>
        </Table>
    )
}
