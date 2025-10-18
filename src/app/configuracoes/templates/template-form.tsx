'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { createTemplate } from '../actions';

interface TemplateFormProps {
    onSuccess: () => void;
}

export function TemplateForm({ onSuccess }: TemplateFormProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [category, setCategory] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            toast({ variant: "destructive", title: "Erro de autenticação", description: "Usuário não encontrado." });
            return;
        }

        if (!title.trim() || !body.trim()) {
            toast({
                variant: 'destructive',
                title: "Campos obrigatórios",
                description: "Título e mensagem são obrigatórios.",
            });
            return;
        }
        
        setIsSaving(true);
        try {
            const result = await createTemplate({ title, body, category, userId: user.uid });
            if (result.success) {
                toast({ title: "Template criado!", description: "Sua mensagem rápida foi salva." });
                setTitle('');
                setBody('');
                setCategory('');
                onSuccess(); // Close the dialog on success
            } else {
                toast({ variant: "destructive", title: "Erro ao criar template", description: result.error });
            }
        } catch (error: any) {
            toast({ variant: "destructive", title: "Erro ao criar template", description: error.message || "Ocorreu um erro desconhecido." });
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
