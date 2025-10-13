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
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-card px-4 sm:px-6">
      <SidebarTrigger className="md:hidden" />
      <div className="hidden md:block">
        <ZapFlowLogo />
      </div>
      <div className="relative flex-1">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar conversas..."
          className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-background"
        />
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="hidden sm:flex">Ambiente: {COMPANY.domainLabel}</Badge>
        
        <Button variant="outline" size="icon" className="h-8 w-8" disabled>
          <Moon className="h-4 w-4" />
          <span className="sr-only">Toggle dark mode</span>
        </Button>
        
        {unreadCount > 0 && (
          <Link href="/inbox" passHref>
             <Button variant="outline" size="icon" className="h-8 w-8 relative">
              <Bell className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {unreadCount}
              </span>
              <span className="sr-only">Ver notificações</span>
            </Button>
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage src="https://picsum.photos/seed/3/40/40" alt="@carlos" />
                <AvatarFallback>CS</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <Link href="/conta">
              <DropdownMenuItem>Perfil</DropdownMenuItem>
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
