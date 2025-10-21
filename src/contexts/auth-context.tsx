'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Auth, onAuthStateChanged, User, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useFirebase, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, writeBatch, collection } from 'firebase/firestore';
import { COMPANY } from '@/lib/company';

interface AuthContextType {
  user: User | null;
  isAuthLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  signup: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth } = useFirebase();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  const login = useCallback(async (email: string, pass: string) => {
    if (!auth) {
      toast({
        variant: "destructive",
        title: "Erro de Autenticação",
        description: "O serviço de autenticação não está disponível.",
      });
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (error: any) {
      console.error("Login failed:", error);
      let description = "Ocorreu um erro durante o login.";
       if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
          description = "Credenciais inválidas. Verifique seu e-mail e senha.";
      }
      toast({
        variant: "destructive",
        title: "Falha no login",
        description: description,
      });
    }
  }, [auth, toast]);

   const signup = useCallback(async (name: string, email: string, pass: string) => {
    if (!auth || !firestore) {
      toast({
        variant: "destructive",
        title: "Erro de Autenticação",
        description: "O serviço de autenticação não está disponível.",
      });
      return;
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      const { user } = userCredential;
      await updateProfile(user, { 
        displayName: name,
        photoURL: `https://picsum.photos/seed/${user.uid}/40/40`,
      });

      const batch = writeBatch(firestore);

      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, {
        id: user.uid,
        name: name,
        email: user.email,
        avatarUrl: `https://picsum.photos/seed/${user.uid}/40/40`,
        role: 'vendedor',
        active: true,
      });

      const companyDocRef = doc(collection(firestore, 'companies'));
      batch.set(companyDocRef, {
          name: COMPANY.name,
          logoUrl: COMPANY.logoUrl,
          userId: user.uid,
      });

      const defaultStages = [
          { name: 'Novo', order: 0 },
          { name: 'Qualificação', order: 1 },
          { name: 'Negociação', order: 2 },
          { name: 'Ganho', order: 3 },
          { name: 'Perdido', order: 4 }
      ];
      
      const stagesRef = collection(firestore, 'users', user.uid, 'pipelineStages');
      defaultStages.forEach(stage => {
          const newStageRef = doc(stagesRef);
          batch.set(newStageRef, { ...stage, userId: user.uid });
      });

      const defaultTemplates = [
        { title: 'Saudação Inicial', body: 'Olá! Obrigado por entrar em contato com a nossa empresa. Como posso te ajudar hoje?', category: 'Boas-vindas', shortcut: '/saudacao' },
        { title: 'Follow-up (Pós-Contato)', body: 'Olá, {{contact.name}}! Passando para saber se você teve um momento para pensar sobre a nossa conversa. Há algo mais em que eu possa ajudar?', category: 'Follow-up', shortcut: '/followup' },
        { title: 'Apresentação de Produto/Serviço', body: 'Conforme conversamos, {{contact.name}}, aqui estão mais detalhes sobre nosso [Produto/Serviço]. Ele pode te ajudar a [Benefício Principal]. Gostaria de agendar uma breve demonstração?', category: 'Apresentação', shortcut: '/produto' },
        { title: 'Confirmação de Agendamento', body: 'Olá! Este é um lembrete amigável da sua reunião conosco amanhã, dia [Data], às [Hora]. Estamos ansiosos para falar com você!', category: 'Agendamento', shortcut: '/lembrete' },
        { title: 'Agradecimento', body: 'Muito obrigado pelo seu tempo e interesse, {{contact.name}}. Se tiver mais alguma dúvida, estou à sua disposição.', category: 'Encerramento', shortcut: '/obrigado' },
      ];

      defaultTemplates.forEach(template => {
          const templateDocRef = doc(collection(firestore, 'templates'));
          batch.set(templateDocRef, {...template, userId: user.uid });
      });


      await batch.commit();

       toast({
        title: "Conta criada com sucesso!",
        description: "Seu novo usuário, etapas do funil e templates iniciais foram criados.",
      });

    } catch (error: any) {
      console.error("Sign-up failed:", error);
      let description = "Não foi possível criar sua conta.";
      if (error.code === 'auth/email-already-in-use') {
        description = "Este endereço de e-mail já está em uso.";
      } else if (error.code === 'auth/weak-password') {
        description = "A senha é muito fraca. Ela deve ter pelo menos 6 caracteres."
      }
      toast({
        variant: "destructive",
        title: "Falha ao criar conta",
        description: description,
      });
    }
  }, [auth, firestore, toast]);

  const logout = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
       toast({
        variant: "destructive",
        title: "Erro ao sair",
        description: "Não foi possível fazer o logout. Tente novamente.",
      });
    }
  }, [auth, toast]);

  return (
    <AuthContext.Provider value={{ user, isAuthLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
