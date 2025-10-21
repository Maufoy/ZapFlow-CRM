'use client';
import { useToast } from '@/hooks/use-toast';
import {
    TableCell,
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
import { MoreHorizontal, Loader2 } from 'lucide-react';
import { Template } from '@/lib/types';
import { useState } from 'react';
import { deleteTemplate } from '../actions';


export function TemplateRow({ template, onEdit }: { template: Template, onEdit: (template: Template) => void }) {
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = async () => {
        if (!template.id) return;
        setIsDeleting(true);
        const result = await deleteTemplate({ templateId: template.id });
        if (result.success) {
            toast({ title: "Template apagado", description: "A mensagem rápida foi removida.", variant: "destructive" });
        } else {
            toast({ variant: 'destructive', title: "Erro ao apagar", description: result.error });
        }
        // No need to set isDeleting back to false, as the component will be removed from the list on success
    };
    
    return (
         <TableRow>
            <TableCell className="font-medium">{template.title}</TableCell>
            <TableCell className="text-muted-foreground">{template.shortcut || '-'}</TableCell>
            <TableCell className="text-muted-foreground max-w-sm truncate">{template.body}</TableCell>
            <TableCell><Badge variant="outline">{template.category || 'Geral'}</Badge></TableCell>
            <TableCell className="text-right">
               <AlertDialog>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={isDeleting}>
                        {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(template)}>Editar</DropdownMenuItem>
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
                      <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                        Sim, apagar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            </TableCell>
        </TableRow>
    )
}
