'use client';

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useState } from 'react';
import { useFirestore } from "@/firebase";
import { createTemplate } from "@/firebase/mutations";

const templateFormSchema = z.object({
    title: z.string().trim().min(1, { message: "O título é obrigatório." }),
    body: z.string().trim().min(1, { message: "A mensagem é obrigatória." }),
    category: z.string().optional(),
    shortcut: z.string().optional().refine(
        (val) => !val || (val.startsWith('/') && !val.includes(' ')),
        { message: 'O atalho deve começar com "/" e não pode conter espaços.' }
    ),
});

type TemplateFormValues = z.infer<typeof templateFormSchema>;

interface TemplateFormProps {
    userId: string;
    onSuccess: () => void;
}

export function TemplateForm({ userId, onSuccess }: TemplateFormProps) {
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isSaving, setIsSaving] = useState(false);
    
    const form = useForm<TemplateFormValues>({
        resolver: zodResolver(templateFormSchema),
        defaultValues: {
            title: '',
            body: '',
            category: '',
            shortcut: ''
        }
    });

    const onSubmit = async (data: TemplateFormValues) => {
        if (!firestore) {
            toast({ variant: "destructive", title: "Erro", description: "Serviço da base de dados indisponível." });
            return;
        }

        setIsSaving(true);
        try {
            // Chama a função de mutação do lado do cliente
            await createTemplate(firestore, { ...data, userId });
            
            toast({ title: "Template criado!", description: "Sua mensagem rápida foi salva com sucesso e estará disponível em breve." });
            form.reset();
            onSuccess();
        } catch (error: any) {
             // Erros de validação ou outros erros inesperados capturados localmente
             toast({ variant: "destructive", title: "Erro inesperado", description: error.message });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-center gap-4">
                            <FormLabel className="text-right">Título</FormLabel>
                            <FormControl className="col-span-3">
                                <Input {...field} />
                            </FormControl>
                            <FormMessage className="col-start-2 col-span-3" />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="shortcut"
                    render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-start gap-4">
                            <FormLabel className="text-right mt-2">Atalho</FormLabel>
                            <div className="col-span-3">
                                <FormControl>
                                    <Input placeholder="Ex: /saudacao" {...field} value={field.value || ''} />
                                </FormControl>
                                <FormDescription className="mt-2">
                                   Opcional. Se preenchido, pode usar o atalho para inserir o template.
                                </FormDescription>
                                <FormMessage />
                            </div>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="body"
                    render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-start gap-4">
                            <FormLabel className="text-right mt-2">Mensagem</FormLabel>
                            <div className="col-span-3">
                                <FormControl>
                                    <Textarea rows={4} {...field} />
                                </FormControl>
                                <FormDescription className="mt-2">
                                    Use `{{contact.name}}` para inserir o nome do contato.
                                </FormDescription>
                                <FormMessage />
                            </div>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-center gap-4">
                            <FormLabel className="text-right">Categoria</FormLabel>
                            <FormControl className="col-span-3">
                                <Input placeholder="Ex: Boas-vindas (opcional)" {...field} value={field.value || ''} />
                            </FormControl>
                             <FormMessage className="col-start-2 col-span-3" />
                        </FormItem>
                    )}
                />
                <DialogFooter>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Salvar Template
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
