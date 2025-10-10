'use client';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { templates } from '@/lib/mock-data';
import { BookText } from 'lucide-react';

interface TemplatePickerProps {
    onSelectTemplate: (body: string) => void;
}

export default function TemplatePicker({ onSelectTemplate }: TemplatePickerProps) {
  const groupedTemplates = templates.reduce((acc, t) => {
    (acc[t.category] = acc[t.category] || []).push(t);
    return acc;
  }, {} as Record<string, typeof templates>);

  return (
    <Popover>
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
          <div className="grid gap-2">
            {Object.entries(groupedTemplates).map(([category, temps]) => (
              <div key={category}>
                <h5 className="text-xs font-semibold text-muted-foreground mb-1">{category}</h5>
                <div className="grid gap-1">
                  {temps.map(template => (
                     <button
                        key={template.id}
                        onClick={() => onSelectTemplate(template.body)}
                        className="text-left text-sm p-2 -mx-2 rounded-md hover:bg-accent"
                    >
                        {template.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
