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
import { MoreHorizontal, QrCode, Loader2, AlertCircle, KeyRound, CheckCircle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Image from 'next/image';
import { useState, useCallback, useEffect, useRef } from 'react';
import { getWhatsappConnectionQrCode, getWhatsappInstanceStatus } from '@/ai/flows/evolution-api';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, deleteDoc, query, where, getDocs, updateDoc } from 'firebase/firestore';
import type { WhatsappInstance } from '@/lib/types';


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
  const { user } = useUser();
  const firestore = useFirestore();
  
  const instanceQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `users/${user.uid}/whatsappInstances`), limit(1));
  }, [firestore, user]);
  
  const { data: instances, isLoading: isLoadingInstances } = useCollection<WhatsappInstance>(instanceQuery);
  const connectedInstance = instances?.[0];

  const [instanceName, setInstanceName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  type Screen = 'initial' | 'qr' | 'apiKey' | 'success';
  const [currentScreen, setCurrentScreen] = useState<Screen>('initial');

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);
  
  const finishConnection = useCallback(async () => {
    if (!user) return;
    
    setIsConnecting(false);
    setQrCode(null);
    stopPolling();
    setCurrentScreen('apiKey');
  }, [user, stopPolling]);

  const handleSaveInstance = async () => {
    if (!user || !instanceName || !apiKey) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Nome da instância e API Key são obrigatórios.' });
      return;
    }

    const instanceRef = collection(firestore, `users/${user.uid}/whatsappInstances`);
    const newInstance: Omit<WhatsappInstance, 'id'> = {
      userId: user.uid,
      instanceName,
      apiKey,
      isConnected: true
    };

    try {
      // Deleta instâncias antigas antes de adicionar a nova, para garantir uma por usuário
      const q = query(instanceRef);
      const existingDocs = await getDocs(q);
      for (const doc of existingDocs.docs) {
        await deleteDoc(doc.ref);
      }

      await addDoc(instanceRef, newInstance);
      setCurrentScreen('success');
       setTimeout(() => {
        setIsDialogOpen(false);
        setCurrentScreen('initial');
      }, 2000);
      toast({
        title: 'WhatsApp Conectado!',
        description: `A instância "${instanceName}" foi configurada com sucesso.`,
      });

    } catch (error: any) {
        console.error("Erro ao salvar instância:", error);
        toast({ variant: 'destructive', title: 'Erro ao Salvar', description: error.message });
    }
  };


  const startPolling = useCallback(() => {
    if (!instanceName || pollingIntervalRef.current) return;

    pollingIntervalRef.current = setInterval(async () => {
      console.log(`Polling de status do WhatsApp para: ${instanceName}`);
      const statusResult = await getWhatsappInstanceStatus({ instanceName });
      
      if (statusResult.error) {
          console.error("Erro no polling:", statusResult.error);
          return;
      }
      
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
    setCurrentScreen('qr');
    
    try {
      const result = await getWhatsappConnectionQrCode({ instanceName });
      
      const errorMessage = result.error || result.errorMessage;
      if (errorMessage) {
        throw new Error(errorMessage);
      }
      
      const responseData = Array.isArray(result) ? result[0] : result;
      const currentState = responseData?.instance?.state || responseData?.instance?.status;

      if (currentState === 'open' || currentState === 'connected') {
        finishConnection();
        return;
      }
      
      if (responseData?.qrcode?.base64) {
        setQrCode(responseData.qrcode.base64); 
        setIsConnecting(true);
        startPolling();
      } else {
        const errorDetail = `A resposta não continha um QR code. Resposta recebida: ${JSON.stringify(result)}`;
        throw new Error(errorDetail);
      }
    } catch (error: any) {
      console.error("Erro na busca do QR Code:", error);
      const errorMessage = error.message || 'Não foi possível conectar ao n8n.';
      setQrError(errorMessage);
      toast({ variant: 'destructive', title: 'Erro de Conexão', description: errorMessage });
    } finally {
      setIsLoadingQr(false);
    }
  }, [instanceName, toast, startPolling, finishConnection]);
  
  const handleInitialConnectClick = () => {
    setIsDialogOpen(true);
    setCurrentScreen('initial');
    setInstanceName('');
    setApiKey('');
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
  };

  const handleDisconnectWhatsapp = async () => {
      if (!connectedInstance) return;

      const instanceDocRef = doc(firestore, `users/${user.uid}/whatsappInstances`, connectedInstance.id);
      try {
        await deleteDoc(instanceDocRef);
        // TODO: Adicionar chamada ao webhook n8n para desconectar a instância na Evolution API
        toast({
            title: 'WhatsApp Desconectado',
            description: `A instância "${connectedInstance.instanceName}" foi desconectada.`,
            variant: 'destructive'
        });
      } catch (error: any) {
        console.error("Erro ao desconectar:", error);
        toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível desconectar a instância.' });
      }
  }
  
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);
  
  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      stopPolling();
      setCurrentScreen('initial');
    }
  }

  const renderDialogContent = () => {
    switch (currentScreen) {
      case 'initial':
        return (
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
        );
      case 'qr':
        return (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Escaneie o QR Code</AlertDialogTitle>
              <AlertDialogDescription>
                Abra o WhatsApp no seu celular, vá para Aparelhos Conectados e escaneie o código.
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
                            <p className="text-xs mt-2 text-muted-foreground break-words">{qrError}</p>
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
        );
        case 'apiKey':
            return (
              <>
                <AlertDialogHeader>
                  <AlertDialogTitle>Conexão Estabelecida!</AlertDialogTitle>
                  <AlertDialogDescription>
                    Sua instância está conectada. Agora, insira sua API Key da Evolution para concluir.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2 py-4">
                  <Label htmlFor="apiKey" className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4" />
                    API Key
                  </Label>
                  <Input
                    id="apiKey"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Sua chave secreta da API"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <Button onClick={handleSaveInstance}>Salvar e Concluir</Button>
                </AlertDialogFooter>
              </>
            );
        case 'success':
            return (
                <>
                <AlertDialogHeader>
                    <div className="flex flex-col items-center justify-center text-center py-8">
                        <CheckCircle className="h-20 w-20 text-green-500 mb-4" />
                        <AlertDialogTitle>Tudo Certo!</AlertDialogTitle>
                        <AlertDialogDescription>
                            Sua integração com o WhatsApp está ativa.
                        </AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                </>
            );
    }
  };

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
                    {isLoadingInstances ? 'Verificando conexão...' : connectedInstance ? `Conectado como "${connectedInstance.instanceName}"` : 'Nenhuma conta conectada.'}
                </p>
            </div>
            {connectedInstance ? (
                <Button variant="destructive" onClick={handleDisconnectWhatsapp}>Desconectar</Button>
            ) : (
                <AlertDialog open={isDialogOpen} onOpenChange={handleDialogChange}>
                  <AlertDialogTrigger asChild>
                    <Button onClick={handleInitialConnectClick}>Conectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    {renderDialogContent()}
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
