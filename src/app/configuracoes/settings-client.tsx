
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, Loader2, AlertCircle, CheckCircle, Trash2, RefreshCw, Upload } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Image from 'next/image';
import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { getWhatsappConnectionQrCode, getWhatsappInstanceStatus } from '@/ai/flows/evolution-api';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, query, where, getDocs, limit, writeBatch, updateDoc, setDoc, addDoc } from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import type { WhatsappInstance, User, Template, Company } from '@/lib/types';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { users as mockUsers } from '@/lib/mock-data';
import { createWhatsappInstance } from './actions';
import { TemplatesList } from './templates/templates-list';
import { TagsAndStagesTab } from './tags-and-stages-tab';
import { TemplateForm } from './templates/template-form';


function GeneralTab() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const companyQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/companies`), limit(1));
  }, [firestore, user]);

  const { data: companyData, isLoading: isLoadingCompany } = useCollection<Company>(companyQuery);
  const company = companyData?.[0];

  const [companyName, setCompanyName] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (company) {
      setCompanyName(company.name);
      setLogoPreview(company.logoUrl || null);
    }
  }, [company]);
  
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'image/jpeg') {
        setLogoFile(file);
        setLogoPreview(URL.createObjectURL(file));
    } else {
        toast({
            variant: 'destructive',
            title: 'Formato de ficheiro inválido',
            description: 'Por favor, selecione um ficheiro JPG.'
        });
    }
  };


  const handleSave = async () => {
    if (!user || !firestore) return;
    setIsSaving(true);
    try {
        let logoUrl = company?.logoUrl || null;

        if (logoFile) {
            const storage = getStorage();
            const fileRef = storageRef(storage, `logos/${user.uid}/${logoFile.name}`);
            const uploadResult = await uploadBytes(fileRef, logoFile);
            logoUrl = await getDownloadURL(uploadResult.ref);
        }
        
        const companyCollectionRef = collection(firestore, `users/${user.uid}/companies`);

        if (company) { // If company exists, update it
          const companyRef = doc(firestore, `users/${user.uid}/companies`, company.id);
          await updateDoc(companyRef, {
              name: companyName,
              logoUrl: logoUrl,
          });
        } else { // If company doesn't exist, create it
          await addDoc(companyCollectionRef, {
            name: companyName,
            logoUrl: logoUrl,
            userId: user.uid,
          });
        }

        toast({ title: 'Sucesso!', description: 'Os dados da empresa foram atualizados.' });
    } catch (error: any) {
        console.error("Error saving company data:", error);
        toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message });
    } finally {
        setIsSaving(false);
    }
  };
  
  if (isLoadingCompany) {
      return (
          <Card>
              <CardHeader>
                  <CardTitle>Geral</CardTitle>
                  <CardDescription>Gerencie as configurações da sua empresa.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                  <Loader2 className="animate-spin" />
                  <p>A carregar dados da empresa...</p>
              </CardContent>
          </Card>
      )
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
          <Input id="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} />
        </div>
        <div className="space-y-2">
            <Label>Logo da Empresa (JPG)</Label>
             <Input id="logo-upload" type="file" accept="image/jpeg" onChange={handleLogoChange} className="hidden" />
             <label htmlFor="logo-upload" className="cursor-pointer">
                <div className="flex items-center justify-center w-full h-32 border-2 border-dashed rounded-lg text-muted-foreground hover:bg-accent">
                    {logoPreview ? (
                        <Image src={logoPreview} alt="Pré-visualização do logo" width={128} height={128} className="object-contain h-full" />
                    ): (
                        <div className="text-center">
                            <Upload className="mx-auto h-8 w-8 mb-2" />
                            <p>Clique para enviar um ficheiro</p>
                        </div>
                    )}
                </div>
            </label>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            ATUALIZAR DADOS DA EMPRESA
        </Button>
      </CardContent>
    </Card>
  )
}


function UsersTab() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [isLoading, setIsLoading] = useState(false);

  const handleInvite = () => {
    // TODO: Implement proper user invitation flow
    toast({
      title: 'Funcionalidade em desenvolvimento',
      description: 'O convite de novos usuários será implementado em breve.',
    });
  };

  const handleDeleteUser = async (userId: string) => {
    if(users.length === 1) {
        toast({
            variant: 'destructive',
            title: 'Não é possível remover o único usuário',
            description: 'Você não pode remover o último usuário da equipe.',
        });
        return;
    }
    // This is now a mock operation
    setUsers(prevUsers => prevUsers.filter(u => u.id !== userId));
    toast({
        title: 'Usuário removido (simulação)',
        description: 'O usuário foi removido da lista local.',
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
        {isLoading ? (
          <p>Carregando usuários...</p>
        ) : (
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
                {users?.map(user => (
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
                           <AlertDialog>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>Editar permissões</DropdownMenuItem>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive">Desativar usuário</DropdownMenuItem>
                                  </AlertDialogTrigger>
                                </DropdownMenuContent>
                              </DropdownMenu>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Esta ação não pode ser desfeita. O usuário será permanentemente removido.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteUser(user.id)}>
                                    Sim, remover
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
        )}
      </CardContent>
    </Card>
  )
}

function IntegrationsTab() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  
  const instanceCollectionQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'whatsappInstances'), where('userId', '==', user.uid), limit(1));
  }, [firestore, user]);
  
  const { data: connectedInstances, isLoading: isLoadingInstances } = useCollection<WhatsappInstance>(instanceCollectionQuery);
  const connectedInstance = connectedInstances?.[0];

  const [instanceName, setInstanceName] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  type Screen = 'initial' | 'qr' | 'success';
  const [currentScreen, setCurrentScreen] = useState<Screen>('initial');

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);
  
  const finishConnection = useCallback(async (currentInstanceName: string) => {
    if (!user || !currentInstanceName) return;

    stopPolling();
    setIsConnecting(false);

    try {
        const result = await createWhatsappInstance({ userId: user.uid, instanceName: currentInstanceName });
        if (!result.success) {
            throw new Error(result.error || 'Falha ao salvar a instância no servidor.');
        }

        setQrCode(null);
        setCurrentScreen('success');
        toast({
            title: 'WhatsApp Conectado!',
            description: `A instância "${currentInstanceName}" foi configurada com sucesso.`,
        });

        setTimeout(() => {
            setIsDialogOpen(false);
            setCurrentScreen('initial');
        }, 2000);

    } catch (error: any) {
        console.error("Erro ao finalizar conexão:", error);
        setQrError(error.message);
        toast({ variant: 'destructive', title: 'Erro de Gravação', description: error.message });
    }
  }, [user, stopPolling, toast]);


  const startPolling = useCallback((currentInstanceName: string) => {
    if (!currentInstanceName || pollingIntervalRef.current) return;

    pollingIntervalRef.current = setInterval(async () => {
      console.log(`Polling de status do WhatsApp para: ${currentInstanceName}`);
      try {
        const statusResult = await getWhatsappInstanceStatus({ instanceName: currentInstanceName });
        
        if (statusResult.error) {
            console.warn("Erro no polling:", statusResult.error);
            // Don't stop polling on transient errors
            return;
        }
        
        const resultData = Array.isArray(statusResult) ? statusResult[0] : statusResult;
        const state = resultData?.instance?.state;

        console.log('Status recebido:', state);

        if (state === 'open') {
            await finishConnection(currentInstanceName);
        }
      } catch (e) {
          console.error("Erro crítico no polling:", e);
      }
    }, 10000);
  }, [finishConnection]);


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
    
    // Pass instanceName directly to dependent functions
    const currentInstanceName = instanceName;
    
    try {
      const result = await getWhatsappConnectionQrCode({ instanceName: currentInstanceName });
      
      const errorMessage = result.error || result.errorMessage;
      if (errorMessage) {
        throw new Error(errorMessage);
      }
      
      const responseData = Array.isArray(result) ? result[0] : result;
      const currentState = responseData?.instance?.state || responseData?.instance?.status;

      if (currentState === 'open' || currentState === 'connected') {
        await finishConnection(currentInstanceName);
        return;
      }
      
      if (responseData?.qrcode?.base64) {
        setQrCode(responseData.qrcode.base64); 
        setIsConnecting(true);
        startPolling(currentInstanceName);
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
    setQrCode(null);
    setQrError(null);
    setIsConnecting(false);
  };

  const handleDisconnectWhatsapp = async () => {
      if (!connectedInstance || !firestore || !user) return;

      const instanceDocRef = doc(firestore, 'whatsappInstances', connectedInstance.id);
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
              <Button onClick={fetchQrCode} disabled={!instanceName}>Gerar QR Code</Button>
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
                 <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">Desconectar</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                        <AlertDialogDescription>Isto irá desconectar a sua instância do WhatsApp. Você precisará escanear o QR Code novamente para reconectar.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDisconnectWhatsapp}>Sim, desconectar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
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

export function SettingsClientPage() {
  const { user, isAuthLoading } = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, isClient, router]);

  const handleEditTemplate = useCallback((template: Template) => {
    setEditingTemplate(template);
    setIsTemplateDialogOpen(true);
  }, []);
  
  const handleOpenNewTemplateDialog = () => {
    setEditingTemplate(null);
    setIsTemplateDialogOpen(true);
  };

  const handleDialogChange = (open: boolean) => {
    if (!open) {
      setEditingTemplate(null);
    }
    setIsTemplateDialogOpen(open);
  };
  
 const handleRestoreTemplates = async () => {
    if (!user || !firestore) {
      toast({ variant: "destructive", title: "Erro", description: "Usuário ou base de dados indisponível." });
      return;
    }
    setIsRestoring(true);

    const defaultTemplates = [
      { title: 'Saudação Inicial', body: 'Olá! Obrigado por entrar em contato com a nossa empresa. Como posso te ajudar hoje?', category: 'Boas-vindas', shortcut: '/saudacao' },
      { title: 'Follow-up (Pós-Contato)', body: 'Olá, {{contact.name}}! Passando para saber se você teve um momento para pensar sobre a nossa conversa. Há algo mais em que eu possa ajudar?', category: 'Follow-up', shortcut: '/followup' },
      { title: 'Apresentação de Produto/Serviço', body: 'Conforme conversamos, {{contact.name}}, aqui estão mais detalhes sobre nosso [Produto/Serviço]. Ele pode te ajudar a [Benefício Principal]. Gostaria de agendar uma breve demonstração?', category: 'Apresentação', shortcut: '/produto' },
      { title: 'Confirmação de Agendamento', body: 'Olá! Este é um lembrete amigável da sua reunião conosco amanhã, dia [Data], às [Hora]. Estamos ansiosos para falar com você!', category: 'Agendamento', shortcut: '/lembrete' },
      { title: 'Agradecimento', body: 'Muito obrigado pelo seu tempo e interesse, {{contact.name}}. Se tiver mais alguma dúvida, estou à sua disposição.', category: 'Encerramento', shortcut: '/obrigado' },
    ];

    try {
      const templatesRef = collection(firestore, 'templates');
      const q = query(templatesRef, where('userId', '==', user.uid));
      const existingTemplatesSnapshot = await getDocs(q);
      const existingTitles = new Set(existingTemplatesSnapshot.docs.map(doc => doc.data().title));
      
      const batch = writeBatch(firestore);
      let templatesAddedCount = 0;

      defaultTemplates.forEach(template => {
        if (!existingTitles.has(template.title)) {
          const newTemplateRef = doc(templatesRef);
          batch.set(newTemplateRef, { ...template, userId: user.uid });
          templatesAddedCount++;
        }
      });

      if (templatesAddedCount > 0) {
        await batch.commit();
        toast({
          title: "Templates restaurados!",
          description: `${templatesAddedCount} templates padrão foram adicionados à sua conta.`,
        });
      } else {
        toast({
          title: "Nenhuma alteração necessária",
          description: "Você já possui todos os templates padrão.",
        });
      }
    } catch (error: any) {
      console.error('Error restoring default templates:', error);
      toast({
        variant: "destructive",
        title: "Erro ao restaurar",
        description: error.message || "Ocorreu um erro desconhecido.",
      });
    } finally {
      setIsRestoring(false);
    }
  };


  if (!isClient || isAuthLoading || !user) {
    return (
        <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <Dialog open={isTemplateDialogOpen} onOpenChange={handleDialogChange}>
        <Tabs defaultValue="general" className="w-full" onValueChange={setActiveTab} value={activeTab}>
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
             <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Templates de Mensagem</CardTitle>
                        <CardDescription>Crie e gerencie suas mensagens rápidas para agilizar o atendimento.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" size="sm" disabled={isRestoring}>
                                    {isRestoring ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                                    Restaurar padrão
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Restaurar templates padrão?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Isto irá adicionar os 5 templates padrão do sistema à sua conta. Templates existentes com o mesmo título não serão duplicados. Deseja continuar?
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleRestoreTemplates}>Sim, restaurar</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                        <DialogTrigger asChild>
                            <Button onClick={handleOpenNewTemplateDialog}>Novo Template</Button>
                        </DialogTrigger>
                    </div>
                </CardHeader>
                <CardContent>
                   {activeTab === 'templates' && <TemplatesList onEditTemplate={handleEditTemplate} />}
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="tags" className="mt-6">
             {activeTab === 'tags' && <TagsAndStagesTab userId={user.uid} />}
        </TabsContent>
        <TabsContent value="integrations" className="mt-6">
            <IntegrationsTab />
        </TabsContent>
        </Tabs>
        <DialogContent className="sm:max-w-[625px]">
            <DialogHeader>
                <DialogTitle>{editingTemplate ? "Editar Template" : "Novo Template"}</DialogTitle>
                <DialogDescription>
                    {editingTemplate ? "Altere as informações do seu template." : "Crie uma nova mensagem rápida para reutilizar nas suas conversas."}
                </DialogDescription>
            </DialogHeader>
            <TemplateForm 
               key={editingTemplate?.id || 'new'}
               userId={user.uid}
               onSuccess={() => handleDialogChange(false)}
               templateToEdit={editingTemplate}
            />
        </DialogContent>
    </Dialog>
  );
}

    