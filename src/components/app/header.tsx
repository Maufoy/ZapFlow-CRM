'use client';
import { useState }from 'react';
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
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import { COMPANY } from '@/lib/company';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { ZapFlowLogo } from '../icons';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Trello,
  BarChart2,
  Settings,
  MoreHorizontal,
  Wifi,
  WifiOff,
  Menu
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';


interface AppHeaderProps {
  unreadCount: number;
  isWhatsappConnected: boolean;
}

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/pipeline', label: 'Pipeline', icon: Trello },
  { href: '/relatorios', label: 'Relatórios', icon: BarChart2 },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
];


function NavItem({ item, unreadCount, isMobile = false, onLinkClick }: { item: typeof navItems[0], unreadCount: number, isMobile?: boolean, onLinkClick?: () => void }) {
    const pathname = usePathname();
    const isActive = pathname === item.href;
    const Icon = item.icon;

    return (
        <Link 
            href={item.href} 
            onClick={onLinkClick}
            className={cn(
              "inline-flex items-center justify-start gap-3 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
              "hover:bg-accent hover:text-accent-foreground h-auto py-2 px-3",
              isActive ? "text-primary bg-accent" : "text-muted-foreground",
              isMobile && "justify-start w-full text-base"
            )}
        >
            <Icon className="h-5 w-5" />
            {item.label}
            {item.href === '/inbox' && unreadCount > 0 && (
                <Badge variant="destructive" className="ml-auto h-5 w-5 flex items-center justify-center p-0 rounded-full">
                    {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
            )}
        </Link>
    );
}

export default function AppHeader({ unreadCount, isWhatsappConnected }: AppHeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
      
      {/* Mobile Menu */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Abrir menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="sm:max-w-xs p-0">
            <div className="flex h-full flex-col">
              <div className="h-16 flex items-center border-b px-6">
                <Link href="/" onClick={() => setIsMobileMenuOpen(false)}>
                  <ZapFlowLogo />
                </Link>
              </div>
              <nav className="flex flex-col gap-1 p-4">
                  {navItems.map((item) => (
                      <NavItem 
                        key={item.href} 
                        item={item} 
                        unreadCount={unreadCount} 
                        isMobile 
                        onLinkClick={() => setIsMobileMenuOpen(false)}
                      />
                  ))}
              </nav>
            </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Logo & Nav */}
      <div className="hidden md:flex items-center gap-6">
        <Link href="/">
          <ZapFlowLogo />
        </Link>
        
        <nav className="flex items-center gap-1">
          {navItems.map((item) => (
              <Link
                key={item.href} 
                href={item.href} 
                className={cn(
                  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                  "hover:bg-accent hover:text-accent-foreground h-auto py-2 px-3",
                  usePathname() === item.href ? "text-primary" : "text-muted-foreground",
                )}
              >
                  {item.label}
                  {item.href === '/inbox' && unreadCount > 0 && (
                      <Badge variant="destructive" className="ml-1 h-5 w-5 flex items-center justify-center p-0 rounded-full">
                          {unreadCount > 9 ? '9+' : unreadCount}
                      </Badge>
                  )}
              </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="text-sm font-medium h-auto py-2 px-3 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                  <MoreHorizontal className="h-5 w-5" />
                  <span className="sr-only">Mais</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Ajuda</DropdownMenuItem>
              <DropdownMenuItem>Documentação</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>

       {/* Mobile Logo (centered when menu is not visible) */}
       <div className="md:hidden flex-1 flex justify-center">
         <Link href="/" className="-ml-10"> {/* Offset to roughly center it */}
           <ZapFlowLogo />
         </Link>
       </div>


      <div className="flex items-center gap-4 ml-auto">
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon">
                        {isWhatsappConnected ? (
                            <Wifi className="h-5 w-5 text-green-500" />
                        ) : (
                            <WifiOff className="h-5 w-5 text-destructive" />
                        )}
                        <span className="sr-only">Status do WhatsApp</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isWhatsappConnected ? 'WhatsApp Conectado' : 'WhatsApp Desconectado'}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>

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
