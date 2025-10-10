'use client';
import AppLayout from '@/components/app/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

export default function AccountPage() {
  const { toast } = useToast();

  const handleSaveProfile = () => {
    toast({ title: 'Perfil salvo', description: 'Suas informações foram atualizadas.' });
  };
  
  const handleSavePassword = () => {
    toast({ title: 'Senha atualizada', description: 'Sua senha foi alterada com sucesso.' });
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight">Minha Conta</h1>
        
        <Card>
          <CardHeader>
            <CardTitle>Perfil</CardTitle>
            <CardDescription>Gerencie as informações do seu perfil público.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src="https://picsum.photos/seed/3/64/64" alt="@carlos" />
                  <AvatarFallback>CS</AvatarFallback>
                </Avatar>
                <Button variant="outline">Alterar Foto</Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" defaultValue="Carlos" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" defaultValue="carlos@example.com" readOnly />
            </div>
            <Button onClick={handleSaveProfile}>Salvar Perfil</Button>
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
              <Input id="currentPassword" type="password" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <Input id="newPassword" type="password" />
            </div>
             <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
              <Input id="confirmPassword" type="password" />
            </div>
            <Button onClick={handleSavePassword}>Alterar Senha</Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
