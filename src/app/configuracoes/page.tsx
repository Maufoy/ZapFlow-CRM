
import { SettingsClientPage } from './settings-client';
import AppLayout from '@/components/app/app-layout';

// This is now a Server Component by default, but the logic is moved to the client component.
export default function SettingsPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <SettingsClientPage />
      </div>
    </AppLayout>
  );
}
