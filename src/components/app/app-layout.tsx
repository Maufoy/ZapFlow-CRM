'use client';
import { type ReactNode, useMemo } from 'react';
import AppHeader from './header';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import type { Conversation, WhatsappInstance } from '@/lib/types';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user } = useUser();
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

  const whatsappInstancesQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    // A consulta agora inclui o filtro 'where' para corresponder às regras de segurança.
    return query(collection(firestore, `users/${user.uid}/whatsappInstances`), where('userId', '==', user.uid), limit(1));
  }, [firestore, user]);
  
  const { data: whatsappInstances } = useCollection<WhatsappInstance>(whatsappInstancesQuery);
  const isWhatsappConnected = whatsappInstances ? whatsappInstances.length > 0 && whatsappInstances[0].isConnected : false;

  return (
      <div className="flex flex-col h-screen">
        <AppHeader unreadCount={totalUnreadCount} isWhatsappConnected={isWhatsappConnected} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-background">
          {children}
        </main>
      </div>
  );
}
