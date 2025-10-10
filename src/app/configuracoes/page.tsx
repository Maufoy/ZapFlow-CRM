import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function UsersTab() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuários e Papéis</CardTitle>
        <CardDescription>Gerencie os membros da sua equipe e suas permissões.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>Em breve: Tabela de usuários com opções de edição.</p>
        <Button>Convidar usuário</Button>
      </CardContent>
    </Card>
  )
}

function TemplatesTab() {
    return (
    <Card>
      <CardHeader>
        <CardTitle>Templates de Mensagem</CardTitle>
        <CardDescription>Crie e gerencie suas mensagens rápidas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>Em breve: Editor e lista de templates.</p>
        <Button>Novo Template</Button>
      </CardContent>
    </Card>
  )
}

function TagsAndStagesTab() {
    return (
    <Card>
      <CardHeader>
        <CardTitle>Tags e Etapas</CardTitle>
        <CardDescription>Personalize as tags e etapas do seu funil.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>Em breve: Gerenciador de tags e etapas do funil.</p>
        <Button>Nova Tag</Button>
      </CardContent>
    </Card>
  )
}

function IntegrationsTab() {
    return (
    <Card>
      <CardHeader>
        <CardTitle>Integrações</CardTitle>
        <CardDescription>Conecte o ZapFlow com outras ferramentas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">Meta (Facebook & Instagram)</h3>
                <p className="text-sm text-muted-foreground">Integre com o Lead Ads e DMs.</p>
            </div>
            <Switch defaultChecked />
        </div>
         <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">WhatsApp Business API</h3>
                <p className="text-sm text-muted-foreground">Conecte sua conta oficial.</p>
            </div>
            <Switch />
        </div>
         <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h3 className="font-semibold">Stape.io</h3>
                <p className="text-sm text-muted-foreground">Envie eventos para o server-side GTM.</p>
            </div>
            <Switch />
        </div>
      </CardContent>
    </Card>
  )
}

export default function SettingsPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <Tabs defaultValue="users" className="w-full">
          <TabsList>
            <TabsTrigger value="users">Usuários e Papéis</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="tags">Tags e Etapas</TabsTrigger>
            <TabsTrigger value="integrations">Integrações</TabsTrigger>
          </TabsList>
          <TabsContent value="users" className="mt-6">
            <UsersTab />
          </TabsContent>
          <TabsContent value="templates" className="mt-6">
            <TemplatesTab />
          </TabsContent>
          <TabsContent value="tags" className="mt-6">
            <TagsAndStagesTab />
          </TabsContent>
          <TabsContent value="integrations" className="mt-6">
            <IntegrationsTab />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
