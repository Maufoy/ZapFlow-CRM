import { Badge } from '@/components/ui/badge';
import type { Tag } from '@/lib/types';
import { cn } from '@/lib/utils';

interface TagBadgeProps {
  tag: Tag;
  className?: string;
}

export default function TagBadge({ tag, className }: TagBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn('text-xs font-normal border-none', tag.color, 'text-white', className)}
    >
      {tag.name}
    </Badge>
  );
}
