'use client';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { COMPANY } from '@/lib/company';
import { useToast } from '@/hooks/use-toast';
import { users, tags as allTags, pipelineStages } from '@/lib/mock-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, QrCode } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Image from 'next/image';
import { useState } from 'react';

function GeneralTab() {
  const { toast } = useToast();
  const handleSave = () => {
    toast({ title: 'Salvo localmente', description: 'As configurações gerais foram salvas.' });
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Geral</CardTitle>
        <CardDescription>Gerencie as configurações da sua empresa.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="companyName">Nome da Empresa</Label>
          <Input id="companyName" defaultValue={COMPANY.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="logoUrl">URL do Logo</Label>
          <Input id="logoUrl" defaultValue={COMPANY.logoUrl} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="domainLabel">Domínio</Label>
          <Input id="domainLabel" defaultValue={COMPANY.domainLabel} readOnly />
        </div>
        <Button onClick={handleSave}>Salvar Alterações</Button>
      </CardContent>
    </Card>
  )
}


function UsersTab() {
  const { toast } = useToast();

  const handleInvite = () => {
    toast({
      title: 'Convite enviado!',
      description: 'Um link de convite foi enviado para o novo usuário (simulado).',
    });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>Equipe</CardTitle>
            <CardDescription>Gerencie os membros da sua equipe e suas permissões.</CardDescription>
        </div>
        <Button onClick={handleInvite}>Convidar usuário</Button>
      </CardHeader>
      <CardContent>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {users.map(user => (
                    <TableRow key={user.id}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                                    <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{user.name}</p>
                                    <p className="text-sm text-muted-foreground">{user.email}</p>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell className="capitalize">{user.role}</TableCell>
                        <TableCell>
                            <Badge variant={user.active ? 'secondary' : 'outline'}>
                                {user.active ? 'Ativo' : 'Inativo'}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                           <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>Editar permissões</DropdownMenuItem>
                                <DropdownMenuItem>Desativar usuário</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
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
        <p>Em breve: Gerenciador de tags ({allTags.length} tags) e etapas do funil ({pipelineStages.length} etapas).</p>
        <Button>Nova Tag</Button>
      </CardContent>
    </Card>
  )
}

function IntegrationsTab() {
  const { toast } = useToast();
  const [isWhatsappConnected, setIsWhatsappConnected] = useState(false);

  const handleConnectWhatsapp = () => {
    // In a real scenario, you would call the Evolution API to get the QR code
    // and then poll for the connection status.
    // Here, we just simulate it.
    setTimeout(() => {
        setIsWhatsappConnected(true);
        toast({
            title: 'WhatsApp Conectado!',
            description: 'Sua conta do WhatsApp foi conectada com sucesso.',
        });
    }, 3000); // Simulate 3 seconds for QR scan
  };

  const handleDisconnectWhatsapp = () => {
      setIsWhatsappConnected(false);
      toast({
          title: 'WhatsApp Desconectado',
          description: 'Sua conta foi desconectada.',
          variant: 'destructive'
      });
  }

    return (
    <Card>
      <CardHeader>
        <CardTitle>Integrações</CardTitle>
        <CardDescription>Conecte o CRM com outras ferramentas.</CardDescription>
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
                <h3 className="font-semibold">WhatsApp Business API (Evolution)</h3>
                <p className="text-sm text-muted-foreground">
                    {isWhatsappConnected ? 'Sua conta está conectada.' : 'Conecte sua conta para sincronizar mensagens.'}
                </p>
            </div>
            {isWhatsappConnected ? (
                <Button variant="destructive" onClick={handleDisconnectWhatsapp}>Desconectar</Button>
            ) : (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button>Conectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Conectar ao WhatsApp</AlertDialogTitle>
                      <AlertDialogDescription>
                        Abra o WhatsApp no seu celular, vá para Aparelhos Conectados e escaneie o código QR abaixo.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex justify-center items-center p-4">
                        <Image
                            src="https://placehold.co/256x256/000000/FFFFFF?text=QR+Code"
                            alt="QR Code Placeholder"
                            width={256}
                            height={256}
                            data-ai-hint="qr code"
                        />
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      {/* This button simulates the connection */}
                      <AlertDialogAction onClick={handleConnectWhatsapp}>Simular Conexão</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            )}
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
        <Tabs defaultValue="integrations" className="w-full">
          <TabsList>
            <TabsTrigger value="general">Geral</TabsTrigger>
            <TabsTrigger value="users">Equipe</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="tags">Tags e Etapas</TabsTrigger>
            <TabsTrigger value="integrations">Integrações</TabsTrigger>
          </TabsList>
          <TabsContent value="general" className="mt-6">
            <GeneralTab />
          </TabsContent>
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
