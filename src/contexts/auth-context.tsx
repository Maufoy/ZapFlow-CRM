'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Auth, onAuthStateChanged, User, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useFirebase, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, writeBatch, collection } from 'firebase/firestore';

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

      // Create a user profile document in Firestore
      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, {
        id: user.uid,
        name: name,
        email: user.email,
        avatarUrl: `https://picsum.photos/seed/${user.uid}/40/40`,
        role: 'vendedor', // Default role
        active: true,
      });

      // Create default pipeline stages for the new user
      const defaultStages = [
          { name: 'Novo', order: 0 },
          { name: 'Qualificação', order: 1 },
          { name: 'Negociação', order: 2 },
          { name: 'Ganho', order: 3 },
          { name: 'Perdido', order: 4 }
      ];
      
      const stagesRef = collection(firestore, 'users', user.uid, 'pipelineStages');
      defaultStages.forEach(stage => {
          const stageDoc = doc(stagesRef); // Auto-generate ID
          batch.set(stageDoc, stage);
      });

      await batch.commit();

       toast({
        title: "Conta criada com sucesso!",
        description: "Seu novo usuário e as etapas padrão do funil foram criados.",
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
