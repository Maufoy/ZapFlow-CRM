
import { SettingsClientPage } from './settings-client';
import AppLayout from '@/components/app/app-layout';
import { getServerSession } from '@/lib/get-server-session';
import { TemplatesList } from './templates/templates-list';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

// This is now a Server Component by default, and it will handle fetching server-side data.
export default async function SettingsPage() {
  const session = await getServerSession();
  const userId = session?.user.uid;

  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <SettingsClientPage>
           <Suspense
              fallback={
                <div className="flex justify-center items-center h-40">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              }
            >
              {userId ? (
                // @ts-ignore: Next.js can handle Server Components as props
                <TemplatesList userId={userId} />
              ) : (
                <p className="text-center text-muted-foreground">Usuário não encontrado. Faça login para ver seus templates.</p>
              )}
            </Suspense>
        </SettingsClientPage>
      </div>
    </AppLayout>
  );
}
