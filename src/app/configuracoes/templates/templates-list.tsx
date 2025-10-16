import { getTemplates, deleteTemplate } from './actions';
import { useToast } from '@/hooks/use-toast';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { BookText, MoreHorizontal } from 'lucide-react';
import { Template } from '@/lib/types';


function TemplateRow({ template, userId }: { template: Template, userId: string }) {
    const { toast } = useToast();

    const handleDelete = async (templateId: string) => {
        const result = await deleteTemplate({ templateId, userId });
        if (result.success) {
            toast({ title: "Template apagado", description: "A mensagem rápida foi removida.", variant: "destructive" });
        } else {
            toast({ variant: 'destructive', title: "Erro ao apagar", description: result.error });
        }
    };
    
    return (
         <TableRow>
            <TableCell className="font-medium">{template.title}</TableCell>
            <TableCell className="text-muted-foreground max-w-sm truncate">{template.body}</TableCell>
            <TableCell><Badge variant="outline">{template.category || 'Geral'}</Badge></TableCell>
            <TableCell className="text-right">
               <AlertDialog>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem disabled>Editar</DropdownMenuItem>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem className="text-destructive">Apagar</DropdownMenuItem>
                      </AlertDialogTrigger>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Apagar "{template.title}"?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita. O template será removido permanentemente.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(template.id)} className="bg-destructive hover:bg-destructive/90">
                        Sim, apagar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            </TableCell>
        </TableRow>
    )
}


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
