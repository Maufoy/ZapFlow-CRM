'use client';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { BookText, Loader2 } from 'lucide-react';
import type { Template } from '@/lib/types';
import { useMemo, useState } from 'react';

interface TemplatePickerProps {
    templates: Template[] | null;
    isLoading: boolean;
    onSelectTemplate: (body: string) => void;
}

export default function TemplatePicker({ templates, isLoading, onSelectTemplate }: TemplatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const groupedTemplates = useMemo(() => {
      if (!templates) return {};
      return templates.reduce((acc, t) => {
        const category = t.category || 'Geral';
        (acc[category] = acc[category] || []).push(t);
        return acc;
    }, {} as Record<string, Template[]>);
  }, [templates]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon">
          <BookText className="h-5 w-5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Templates de Mensagem</h4>
            <p className="text-sm text-muted-foreground">
              Selecione uma mensagem pronta para usar.
            </p>
          </div>
           {isLoading ? (
                <div className="flex justify-center items-center p-4">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : templates && templates.length > 0 ? (
                 <div className="grid gap-2 max-h-60 overflow-y-auto">
                    {Object.entries(groupedTemplates).sort(([a], [b]) => a.localeCompare(b)).map(([category, temps]) => (
                    <div key={category}>
                        <h5 className="text-xs font-semibold text-muted-foreground mb-1 px-2">{category}</h5>
                        <div className="grid gap-1">
                        {temps.map(template => (
                            <button
                                key={template.id}
                                onClick={() => {
                                    onSelectTemplate(template.body);
                                    setIsOpen(false);
                                }}
                                className="text-left text-sm p-2 -mx-2 rounded-md hover:bg-accent"
                            >
                                {template.title}
                            </button>
                        ))}
                        </div>
                    </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-center text-muted-foreground py-4">Nenhum template encontrado.</p>
            )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
