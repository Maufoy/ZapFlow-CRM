'use client';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components_ui/card';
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
import { MoreHorizontal, QrCode, Loader2, AlertCircle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Image from 'next/image';
import { useState, useCallback, useEffect, useRef } from 'react';
import { getWhatsappConnectionQrCode, getWhatsappInstanceStatus } from '@/ai/flows/evolution-api';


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
  const [instanceName, setInstanceName] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showQrScreen, setShowQrScreen] = useState(false);

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);
  
  const finishConnection = useCallback(() => {
    setIsWhatsappConnected(true);
    setIsConnecting(false);
    setQrCode(null);
    stopPolling();
    setIsDialogOpen(false);
    setShowQrScreen(false);
    toast({
      title: 'WhatsApp Conectado!',
      description: `A instância "${instanceName}" foi conectada com sucesso.`,
    });
  }, [instanceName, stopPolling, toast]);

  const startPolling = useCallback(() => {
    if (!instanceName || pollingIntervalRef.current) return;

    pollingIntervalRef.current = setInterval(async () => {
      console.log(`Polling de status do WhatsApp para: ${instanceName}`);
      const statusResult = await getWhatsappInstanceStatus({ instanceName });
      
      if (statusResult.error) {
          console.error("Erro no polling:", statusResult.error);
          return;
      }
      
      // A resposta pode ser um array com um objeto, ou apenas o objeto
      const resultData = Array.isArray(statusResult) ? statusResult[0] : statusResult;
      const state = resultData?.instance?.state;

      console.log('Status recebido:', state);

      if (state === 'open') {
        finishConnection();
      }
    }, 10000);
  }, [instanceName, finishConnection]);


  const fetchQrCode = useCallback(async () => {
    if (!instanceName) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Por favor, insira um nome para a instância.' });
      return;
    }

    setIsLoadingQr(true);
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
    setShowQrScreen(true);
    
    try {
      console.log(`Buscando QR code para a instância: ${instanceName}...`);
      const result = await getWhatsappConnectionQrCode({ instanceName });
      
      if (result.error) {
        throw new Error(result.error);
      }
      
      // O n8n pode retornar um array, então sempre pegamos o primeiro elemento se for o caso.
      const responseData = Array.isArray(result) ? result[0] : result;

      // Cenário 1: Instância já está conectada (vem do fluxo de status)
      const currentState = responseData?.instance?.state || responseData?.instance?.status;
      if (currentState === 'open' || currentState === 'connected') {
        console.log("Instância já está conectada.");
        finishConnection();
        return;
      }

      // Cenário 2: QR Code foi gerado
      if (responseData?.qrcode?.base64) {
        console.log("QR Code base64 recebido.");
        setQrCode(responseData.qrcode.base64); 
        setIsConnecting(true);
        startPolling();
      } else {
        // Cenário 3: Resposta inesperada
        console.error("Erro ao obter QR code: a resposta não continha a propriedade esperada. Resposta recebida:", JSON.stringify(result, null, 2));
        const errorMessage = `Não foi possível obter o QR Code. A resposta do n8n não continha a propriedade 'qrcode.base64'. Resposta: ${JSON.stringify(result)}`;
        setQrError(errorMessage);
        setShowQrScreen(true);
        toast({ variant: 'destructive', title: 'Erro ao Gerar QR Code', description: errorMessage });
      }
    } catch (error: any) {
      console.error("Erro na busca do QR Code:", error);
      const errorMessage = error.message || 'Não foi possível conectar ao n8n.';
      setQrError(errorMessage);
      setShowQrScreen(true); 
      toast({ variant: 'destructive', title: 'Erro de Conexão', description: errorMessage });
    } finally {
      setIsLoadingQr(false);
    }
  }, [instanceName, toast, startPolling, finishConnection]);
  
  const handleInitialConnectClick = () => {
    setIsDialogOpen(true);
    // Reseta estados anteriores
    setShowQrScreen(false);
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
    setInstanceName('');
  };

  const handleDisconnectWhatsapp = () => {
      setIsWhatsappConnected(false);
      // TODO: Adicionar chamada ao webhook n8n para desconectar a instância
      toast({
          title: 'WhatsApp Desconectado',
          description: 'Sua conta foi desconectada (simulado).',
          variant: 'destructive'
      });
  }
  
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);
  
  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      stopPolling();
      setShowQrScreen(false); // Reseta a tela do QR ao fechar o diálogo
    }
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
                <h3 className="font-semibold">WhatsApp Business API (via n8n)</h3>
                <p className="text-sm text-muted-foreground">
                    {isWhatsappConnected ? 'Sua conta está conectada.' : 'Conecte sua conta para sincronizar mensagens.'}
                </p>
            </div>
            {isWhatsappConnected ? (
                <Button variant="destructive" onClick={handleDisconnectWhatsapp}>Desconectar</Button>
            ) : (
                <AlertDialog open={isDialogOpen} onOpenChange={handleDialogChange}>
                  <AlertDialogTrigger asChild>
                    <Button onClick={handleInitialConnectClick}>Conectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    {!showQrScreen ? (
                      <>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Conectar ao WhatsApp</AlertDialogTitle>
                          <AlertDialogDescription>
                            Digite um nome para sua instância. Use apenas letras, números e underscore (_).
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="space-y-2 py-4">
                          <Label htmlFor="instanceName">Nome da Instância</Label>
                          <Input
                            id="instanceName"
                            value={instanceName}
                            onChange={(e) => setInstanceName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                            placeholder="Ex: minha_empresa_1"
                          />
                        </div>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <Button onClick={fetchQrCode}>Gerar QR Code</Button>
                        </AlertDialogFooter>
                      </>
                    ) : (
                      <>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Conectar ao WhatsApp</AlertDialogTitle>
                          <AlertDialogDescription>
                            Abra o WhatsApp no seu celular, vá para Aparelhos Conectados e escaneie o código QR abaixo.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="flex justify-center items-center p-4 h-64 bg-secondary/50 rounded-md">
                            {isLoadingQr && <Loader2 className="h-16 w-16 animate-spin text-primary" />}
                            {qrCode && !isLoadingQr && (
                                <Image
                                    src={qrCode}
                                    alt="QR Code do WhatsApp"
                                    width={256}
                                    height={256}
                                />
                            )}
                            {qrError && !isLoadingQr && (
                                <div className="text-center text-destructive space-y-4">
                                    <AlertCircle className="h-16 w-16 mx-auto" />
                                    <div>
                                        <p className="font-semibold">Erro de Conexão</p>
                                        <p className="text-xs mt-2 text-muted-foreground">{qrError}</p>
                                    </div>
                                    <Button onClick={fetchQrCode}>Tentar Novamente</Button>
                                </div>
                            )}
                        </div>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          {isConnecting && !qrError && (
                            <Button disabled>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Aguardando conexão...
                            </Button>
                          )}
                        </AlertDialogFooter>
                      </>
                    )}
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
