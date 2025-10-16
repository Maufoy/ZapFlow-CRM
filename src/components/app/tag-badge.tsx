'use client';
import { Badge } from '@/components/ui/badge';
import type { Tag } from '@/lib/types';
import { cn } from '@/lib/utils';

interface TagBadgeProps {
  tag: Tag;
  className?: string;
}

const colorMap: Record<string, string> = {
    'bg-blue-500': 'bg-blue-100 text-blue-800',
    'bg-pink-500': 'bg-pink-100 text-pink-800',
    'bg-yellow-500': 'bg-yellow-100 text-yellow-800',
    'bg-green-500': 'bg-green-100 text-green-800',
    'bg-purple-500': 'bg-purple-100 text-purple-800',
    'bg-red-500': 'bg-red-100 text-red-800',
    'bg-indigo-500': 'bg-indigo-100 text-indigo-800',
    'bg-teal-500': 'bg-teal-100 text-teal-800',
};


export default function TagBadge({ tag, className }: TagBadgeProps) {
  const pastelColorClass = colorMap[tag.color] || 'bg-gray-100 text-gray-800';

  return (
    <Badge
      variant="secondary"
      className={cn('text-xs font-normal border-transparent', pastelColorClass, className)}
    >
      {tag.name}
    </Badge>
  );
}
