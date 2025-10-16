import type { Message } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Check, CheckCheck } from 'lucide-react';
import { format } from 'date-fns';

interface MessageBubbleProps {
  message: Message;
}

function MessageStatus({ status }: { status: Message['status'] }) {
  if (status === 'sent') {
    return <Check className="h-4 w-4" />;
  }
  if (status === 'delivered') {
    return <CheckCheck className="h-4 w-4" />;
  }
  if (status === 'read') {
    return <CheckCheck className="h-4 w-4 text-blue-500" />;
  }
  return null;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isOut = message.direction === 'out';
  
  // Convert Firestore Timestamp to JS Date
  const messageDate = message.timestamp ? new Date(message.timestamp.seconds * 1000 + message.timestamp.nanoseconds / 1000000) : new Date();

  return (
    <div className={cn('flex items-end gap-2', isOut ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-xl rounded-lg px-4 py-2 shadow-md',
          isOut ? 'bg-primary text-primary-foreground' : 'bg-card'
        )}
      >
        <p className="text-sm whitespace-pre-wrap">{message.text}</p>
        <div className="flex items-center justify-end gap-1 mt-1">
          <span className={cn('text-xs', isOut ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
            {format(messageDate, 'HH:mm')}
          </span>
          {isOut && <MessageStatus status={message.status} />}
        </div>
      </div>
    </div>
  );
}
