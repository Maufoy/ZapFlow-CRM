'use client';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, Smile, Send, CircleDollarSign } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import TemplatePicker from './template-picker';
import { useToast } from '@/hooks/use-toast';
import type { Conversation, Template } from '@/lib/types';

interface ComposerProps {
  conversation: Conversation;
  onSendMessage: (text: string) => Promise<void>;
  templates?: Template[] | null;
  isLoadingTemplates?: boolean;
}

export default function Composer({ conversation, onSendMessage, templates, isLoadingTemplates }: ComposerProps) {
  const [text, setText] = useState('');
  const { toast } = useToast();

  const handleTemplateSelect = useCallback((templateBody: string) => {
    const contactName = conversation.contact.name || '';
    const processedBody = templateBody.replace(/{{contact.name}}/g, contactName);
    
    setText(processedBody);
    toast({
        title: "Template inserido",
        description: "O texto do template foi inserido e personalizado.",
    });
  }, [conversation.contact.name, toast]);

  useEffect(() => {
    if (!templates || !text) return;

    const shortcutMatch = text.match(/^\/(\S+)/);
    if (shortcutMatch) {
      const shortcut = shortcutMatch[0];
      const matchedTemplate = templates.find(t => t.shortcut === shortcut);
      
      if (matchedTemplate) {
        handleTemplateSelect(matchedTemplate.body);
      }
    }
  }, [text, templates, handleTemplateSelect]);


  const handleSend = async () => {
    if (text.trim()) {
      await onSendMessage(text);
      setText('');
    }
  };

  return (
    <div className="border-t p-4 bg-card">
      <div className="relative">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Digite sua mensagem ou um atalho como /saudacao..."
          className="pr-4 min-h-[60px] bg-secondary border-none"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1">
          <TemplatePicker 
            onSelectTemplate={handleTemplateSelect} 
            templates={templates || []}
            isLoading={isLoadingTemplates || false}
          />
          <Button variant="ghost" size="icon">
            <Paperclip className="h-5 w-5 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon">
            <Smile className="h-5 w-5 text-muted-foreground" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="secondary" className="hover:bg-green-600 hover:text-white">
                <CircleDollarSign className="h-4 w-4 mr-2" />
                Venda
            </Button>
            <Button onClick={handleSend}><Send className="h-4 w-4 mr-2" />Enviar</Button>
        </div>
      </div>
    </div>
  );
}
