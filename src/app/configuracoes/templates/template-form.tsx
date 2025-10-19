'use client';

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { createTemplate } from '../actions';
import { useToast } from "@/hooks/use-toast";
import { useState } from 'react';

const templateFormSchema = z.object({
    title: z.string().trim().min(1, { message: "O título é obrigatório." }),
    body: z.string().trim().min(1, { message: "A mensagem é obrigatória." }),
    category: z.string().optional(),
});

type TemplateFormValues = z.infer<typeof templateFormSchema>;

interface TemplateFormProps {
    userId: string;
    onSuccess: () => void;
}

export function TemplateForm({ userId, onSuccess }: TemplateFormProps) {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    
    const form = useForm<TemplateFormValues>({
        resolver: zodResolver(templateFormSchema),
        defaultValues: {
            title: '',
            body: '',
            category: ''
        }
    });

    const onSubmit = async (data: TemplateFormValues) => {
        setIsSaving(true);
        try {
            const result = await createTemplate({ ...data, userId });
            if (result.success) {
                toast({ title: "Template criado!", description: "Sua mensagem rápida foi salva." });
                form.reset();
                onSuccess();
            } else {
                toast({ variant: "destructive", title: "Erro ao criar template", description: result.error || 'Ocorreu um erro desconhecido.' });
            }
        } catch (error: any) {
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
                    name="body"
                    render={({ field }) => (
                        <FormItem className="grid grid-cols-4 items-start gap-4">
                            <FormLabel className="text-right mt-2">Mensagem</FormLabel>
                            <FormControl className="col-span-3">
                                <Textarea rows={4} {...field} />
                            </FormControl>
                             <FormMessage className="col-start-2 col-span-3" />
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
                                <Input placeholder="Ex: Boas-vindas (opcional)" {...field} />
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
