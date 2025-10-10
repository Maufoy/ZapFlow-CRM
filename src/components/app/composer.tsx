'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, Smile, Send } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import TemplatePicker from './template-picker';
import { useToast } from '@/hooks/use-toast';
import { Chip } from '../ui/chip';

interface ComposerProps {
  onSendMessage: (text: string) => void;
}

export default function Composer({ onSendMessage }: ComposerProps) {
  const [text, setText] = useState('');
  const { toast } = useToast();

  const handleSend = () => {
    if (text.trim()) {
      onSendMessage(text);
      setText('');
      toast({
        title: "Mensagem enviada (mock)",
        description: "Sua mensagem foi adicionada à conversa.",
      });
    }
  };

  const handleTemplateSelect = (templateBody: string) => {
    setText(templateBody);
    toast({
        title: "Template inserido",
        description: "O texto do template foi inserido na caixa de mensagem.",
    });
  };

  return (
    <div className="border-t p-4 bg-card">
      <div className="mb-2 flex flex-wrap gap-2">
        <Chip>Responder em 5 min</Chip>
        <Chip>Agendar lembrete</Chip>
        <Chip>Marcar pendente</Chip>
      </div>
      <div className="relative">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="pr-24 min-h-[60px]"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleSend}>
            <Send className="h-5 w-5 text-primary" />
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1">
          <TemplatePicker onSelectTemplate={handleTemplateSelect} />
          <Button variant="ghost" size="icon">
            <Paperclip className="h-5 w-5 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon">
            <Smile className="h-5 w-5 text-muted-foreground" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="secondary">Marcar como resolvido</Button>
            <Button>Transferir</Button>
        </div>
      </div>
    </div>
  );
}
