'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createTemplate } from './actions';

interface TemplateFormProps {
    userId: string;
    onSave: () => void;
}

export function TemplateForm({ userId, onSave }: TemplateFormProps) {
    const { toast } = useToast();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [category, setCategory] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // A validação primária ainda pode acontecer aqui para feedback rápido
        if (!title.trim() || !body.trim()) {
            toast({
                variant: 'destructive',
                title: 'Campos obrigatórios',
                description: 'Título e mensagem são obrigatórios.'
            });
            return;
        }

        setIsSaving(true);
        try {
            const result = await createTemplate({ title, body, category, userId });

            if (result.success) {
                toast({ title: "Template criado!", description: "Sua mensagem rápida foi salva." });
                onSave(); // Closes the dialog
                setTitle('');
                setBody('');
                setCategory('');
            } else {
                // Ação específica se a criação falhar (ex: validação do servidor)
                toast({
                    variant: 'destructive',
                    title: "Erro ao criar template",
                    description: result.error || "Ocorreu um erro desconhecido."
                });
            }
        } catch (error: any) {
            // Fallback para erros inesperados de rede/servidor
            toast({
                variant: 'destructive',
                title: "Erro inesperado",
                description: error.message || "Não foi possível conectar ao servidor."
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="title" className="text-right">
                    Título
                </Label>
                <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="col-span-3"
                    required
                />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="body" className="text-right mt-2">
                    Mensagem
                </Label>
                <Textarea
                    id="body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="col-span-3"
                    rows={4}
                    required
                />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category" className="text-right">
                    Categoria
                </Label>
                <Input
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="col-span-3"
                    placeholder="Ex: Boas-vindas (opcional)"
                />
            </div>
            <DialogFooter>
                <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Salvar Template
                </Button>
            </DialogFooter>
        </form>
    );
}
