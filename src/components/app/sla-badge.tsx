import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

interface SlaBadgeProps {
  status: 'verde' | 'amarelo' | 'vermelho';
}

const statusClasses = {
  verde: 'bg-sla-green',
  amarelo: 'bg-sla-yellow',
  vermelho: 'bg-sla-red',
};

export default function SlaBadge({ status }: SlaBadgeProps) {
  return (
    <div
      className={cn(
        'w-3 h-3 rounded-full flex-shrink-0',
        statusClasses[status]
      )}
      title={`SLA: ${status}`}
    />
  );
}
