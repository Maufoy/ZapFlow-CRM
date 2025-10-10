'use client';
import { ZapFlowLogo } from '@/components/icons';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Trello,
  BarChart2,
  Settings,
  LogOut,
  PanelLeft,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/pipeline', label: 'Pipeline', icon: Trello },
  { href: '/relatorios', label: 'Relatórios', icon: BarChart2 },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
];

function NavItem({ item }: { item: typeof navItems[0] }) {
    const pathname = usePathname();
    const { state, isMobile } = useSidebar();
    const isActive = pathname === item.href;

    const buttonContent = (
        <>
            <item.icon />
            <span>{item.label}</span>
        </>
    );

    if (state === 'collapsed' && !isMobile) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <Link href={item.href} legacyBehavior={false}>
                        <SidebarMenuButton as="a" isActive={isActive}>
                            {buttonContent}
                        </SidebarMenuButton>
                    </Link>
                </TooltipTrigger>
                <TooltipContent side="right" align="center">
                    {item.label}
                </TooltipContent>
            </Tooltip>
        );
    }

    return (
        <Link href={item.href} legacyBehavior={false}>
            <SidebarMenuButton as="a" isActive={isActive}>
                {buttonContent}
            </SidebarMenuButton>
        </Link>
    );
}

export default function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex items-center justify-between">
        <ZapFlowLogo />
        <SidebarTrigger className="hidden md:flex" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
                <NavItem item={item} />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
           <SidebarMenuItem>
              <SidebarTrigger asChild>
                <SidebarMenuButton tooltip="Recolher">
                  <PanelLeft />
                  <span>Recolher</span>
                </SidebarMenuButton>
              </SidebarTrigger>
            </SidebarMenuItem>
          <SidebarMenuItem>
             <Link href="/logout" legacyBehavior={false}>
                <SidebarMenuButton as="a" tooltip="Sair">
                    <LogOut />
                    <span>Sair</span>
                </SidebarMenuButton>
              </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
