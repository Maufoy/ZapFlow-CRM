import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Moon, Search, Bell } from 'lucide-react';
import { COMPANY } from '@/lib/company';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { ZapFlowLogo } from '../icons';

interface AppHeaderProps {
  unreadCount: number;
}

export default function AppHeader({ unreadCount }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
      <SidebarTrigger className="md:hidden" />
      
      <div className="relative flex-1">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar conversas..."
          className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-secondary border-none"
        />
      </div>
      <div className="flex items-center gap-4">
        
        {unreadCount > 0 && (
          <Link href="/inbox" passHref>
             <Button variant="ghost" size="icon" className="h-8 w-8 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
              <span className="sr-only">Ver notificações</span>
            </Button>
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarImage src="https://picsum.photos/seed/3/40/40" alt="@carlos" />
                <AvatarFallback>CS</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <Link href="/conta">
              <DropdownMenuItem>Minha Conta</DropdownMenuItem>
            </Link>
            <DropdownMenuItem>Assinatura</DropdownMenuItem>
            <DropdownMenuSeparator />
            <Link href="/logout">
              <DropdownMenuItem>Sair</DropdownMenuItem>
            </Link>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
