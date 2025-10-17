
import { SettingsClientPage } from './settings-client';
import AppLayout from '@/components/app/app-layout';

// A página agora renderiza o client component diretamente,
// que cuidará da lógica de autenticação.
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
