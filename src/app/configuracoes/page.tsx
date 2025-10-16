
import { SettingsClientPage } from './settings-client';
import AppLayout from '@/components/app/app-layout';
import { getServerSession } from '@/lib/get-server-session';
import { TemplatesList } from './templates/templates-list';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

// Este é um Server Component que pode ser async
async function TemplatesTab({ userId }: { userId: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Templates de Mensagem</CardTitle>
          <CardDescription>Crie e gerencie suas mensagens rápidas para agilizar o atendimento.</CardDescription>
        </div>
        {/* A Dialog para criar template precisa ser um Client Component ou estar dentro de um.
            Por simplicidade, mantemos a lógica de abertura no client-side.
            O botão para abrir pode ficar aqui. A lógica de criação será refeita no client-side.
        */}
         <Dialog>
            <DialogTrigger asChild>
                <Button>Novo Template</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                    <DialogTitle>Novo Template</DialogTitle>
                    <DialogDescription>
                        Crie uma nova mensagem rápida para reutilizar nas suas conversas.
                    </DialogDescription>
                </DialogHeader>
                {/* O formulário será controlado no lado do cliente */}
                 <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="title" className="text-right">
                            Título
                        </Label>
                        <Input id="title" className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-start gap-4">
                        <Label htmlFor="body" className="text-right mt-2">
                            Mensagem
                        </Label>
                        <Textarea id="body" className="col-span-3" rows={4} />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="category" className="text-right">
                            Categoria
                        </Label>
                        <Input id="category" className="col-span-3" placeholder="Ex: Boas-vindas (opcional)" />
                    </div>
                </div>
                <DialogFooter>
                  {/* O botão de salvar terá sua lógica no client-side */}
                  <Button type="submit">Salvar Template</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Suspense
          fallback={
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          }
        >
          {/* @ts-ignore: Next.js pode lidar com Server Components aqui */}
          <TemplatesList userId={userId} />
        </Suspense>
      </CardContent>
    </Card>
  );
}


// A página principal continua a ser um Server Component
export default async function SettingsPage() {
  const session = await getServerSession();
  const userId = session?.user.uid;

  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        {userId ? (
            <SettingsClientPage
                templatesTabContent={<TemplatesTab userId={userId}/>}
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
