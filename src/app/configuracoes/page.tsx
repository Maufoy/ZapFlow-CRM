
import { SettingsClientPage } from './settings-client';
import AppLayout from '@/components/app/app-layout';
import { getServerSession } from '@/lib/get-server-session';
import { TagsAndStagesTab } from './tags-and-stages-tab';

// A página principal continua a ser um Server Component
export default async function SettingsPage() {
  const session = await getServerSession();
  const userId = session?.user.uid;

  // A TagsAndStagesTab é segura para ser passada como server component
  const tagsAndStagesTabContent = userId ? <TagsAndStagesTab userId={userId} /> : null;

  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        {userId ? (
            <SettingsClientPage
                userId={userId}
                tagsAndStagesTabContent={tagsAndStagesTabContent}
            />
        ) : (
            <div className="flex items-center justify-center min-h-[400px]">
                <p>Usuário não autenticado. Por favor, faça login.</p>
            </div>
        )}
      </div>
    </AppLayout>
  );
}
