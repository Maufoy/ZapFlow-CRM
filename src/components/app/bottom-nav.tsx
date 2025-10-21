
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Trello,
  Settings,
} from 'lucide-react';
import { Badge } from '../ui/badge';

interface BottomNavProps {
  unreadCount: number;
}

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/pipeline', label: 'Pipeline', icon: Trello },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/configuracoes', label: 'Ajustes', icon: Settings },
];

export default function BottomNav({ unreadCount }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border z-40">
      <nav className="flex justify-around items-center h-full">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center w-full h-full text-xs gap-1 relative',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
              {item.href === '/inbox' && unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute top-1 right-3 h-5 w-5 flex items-center justify-center p-0 rounded-full"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
