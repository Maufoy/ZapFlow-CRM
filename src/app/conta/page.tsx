'use client';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/auth-context';
import { useState, useEffect } from 'react';
import { updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AccountPage() {
  const { toast } = useToast();
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && !isAuthLoading && !user) {
      router.push('/login');
    } else if (user?.displayName) {
      setName(user.displayName);
    }
  }, [user, isAuthLoading, isClient, router]);

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!name.trim()) {
        toast({ variant: 'destructive', title: 'Erro', description: 'O nome não pode estar em branco.'});
        return;
    }
    
    setIsSavingProfile(true);
    try {
      await updateProfile(user, { displayName: name });
      toast({ title: 'Perfil salvo', description: 'Suas informações foram atualizadas.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message });
      console.error(error);
    } finally {
        setIsSavingProfile(false);
    }
  };
  
  const handleSavePassword = async () => {
     if (!user || !user.email) {
        toast({ variant: 'destructive', title: 'Erro', description: 'Usuário não encontrado.' });
        return;
    }
    if (newPassword !== confirmPassword) {
        toast({ variant: 'destructive', title: 'Erro', description: 'As novas senhas não coincidem.' });
        return;
    }
    if (!currentPassword || !newPassword) {
        toast({ variant: 'destructive', title: 'Erro', description: 'Por favor, preencha todos os campos de senha.' });
        return;
    }

    setIsSavingPassword(true);
    try {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
        toast({ title: 'Senha atualizada', description: 'Sua senha foi alterada com sucesso.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
    } catch (error: any) {
        let description = 'Ocorreu um erro ao alterar a senha.';
        if (error.code === 'auth/wrong-password') {
            description = 'A senha atual está incorreta. Tente novamente.';
        } else if (error.code === 'auth/weak-password') {
            description = 'A nova senha é muito fraca. Ela deve ter pelo menos 6 caracteres.';
        }
        toast({ variant: 'destructive', title: 'Erro ao alterar senha', description });
        console.error(error);
    } finally {
        setIsSavingPassword(false);
    }
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  if (!isClient || isAuthLoading || !user) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight">Minha Conta</h1>
        
        <Card>
          <CardHeader>
            <CardTitle>Perfil</CardTitle>
            <CardDescription>Gerencie as informações do seu perfil.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user?.photoURL || undefined} alt={user?.displayName || 'Avatar'} />
                  <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                </Avatar>
                <Button variant="outline" disabled>Alterar Foto (em breve)</Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={user?.email || ''} readOnly disabled />
            </div>
            <Button onClick={handleSaveProfile} disabled={isSavingProfile}>
              {isSavingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar Perfil
            </Button>
          </CardContent>
        </Card>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle>Senha</CardTitle>
            <CardDescription>Altere sua senha de acesso.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Senha Atual</Label>
              <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
             <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
              <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <Button onClick={handleSavePassword} disabled={isSavingPassword}>
              {isSavingPassword && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Alterar Senha
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
