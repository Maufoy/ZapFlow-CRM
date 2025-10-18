'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TemplateFormProps {
    onSave: (payload: { title: string, body: string, category: string }) => Promise<{ success: boolean, error?: string }>;
}

export function TemplateForm({ onSave }: TemplateFormProps) {
    const { toast } = useToast();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [category, setCategory] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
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
            const result = await onSave({ title, body, category });

            if (result.success) {
                setTitle('');
                setBody('');
                setCategory('');
            }
        } catch (error: any) {
            // Fallback for unexpected errors not caught by the parent handler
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
