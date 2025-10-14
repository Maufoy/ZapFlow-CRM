'use client';
import { type ReactNode, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import AppSidebar from './sidebar';
import AppHeader from './header';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { useAuth } from '@/contexts/auth-context';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { Conversation } from '@/lib/types';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();

  const conversationsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/conversations`));
  }, [firestore, user]);

  const { data: conversations } = useCollection<Conversation>(conversationsQuery);
  
  const totalUnreadCount = useMemo(() => {
    if (!conversations) return 0;
    return conversations.reduce((acc, conv) => acc + (conv.unreadCount || 0), 0);
  }, [conversations]);


  useEffect(() => {
    // This effect runs only on the client.
    if (!isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, router]);

  // While loading, or if no user, render nothing to avoid hydration mismatch.
  // The useEffect will handle the redirect.
  if (isAuthLoading || !user) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <div className="flex flex-col h-screen">
          <AppHeader unreadCount={totalUnreadCount} />
          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-background">
            {children}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
