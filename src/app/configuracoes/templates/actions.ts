'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, doc } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import type { Template } from '@/lib/types';
import { getServerSession } from '@/lib/get-server-session';

// A Server Action agora não recebe mais o userId no payload.
interface TemplatePayload {
  title: string;
  body: string;
  category: string;
}

interface DeletePayload {
    userId: string;
    templateId: string;
}

export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Obtém a sessão do utilizador de forma segura no servidor.
    const session = await getServerSession();
    if (!session?.user?.uid) {
        return { success: false, error: 'Authentication required.' };
    }
    const userId = session.user.uid;

    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);

    const templatesRef = db.collection('templates');
    
    // 2. Usa o userId obtido do servidor.
    const newTemplate: Omit<Template, 'id'> = {
      title: payload.title,
      body: payload.body,
      category: payload.category || '',
      userId: userId,
    };

    await templatesRef.add(newTemplate);
    
    revalidatePath('/configuracoes');

    return { success: true };
  } catch (error: any) {
    console.error('Error creating template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
  }
}

export async function deleteTemplate(payload: DeletePayload): Promise<{ success: boolean; error?: string }> {
     try {
        const adminApp = initializeAdminApp();
        const db = getFirestore(adminApp);

        // Security: We don't technically need to check the userId here if rules are set up,
        // but it's good practice for server-side actions.
        const templateRef = doc(db, 'templates', payload.templateId);
        const templateDoc = await templateRef.get();
        if (!templateDoc.exists() || templateDoc.data()?.userId !== payload.userId) {
           return { success: false, error: 'Permission denied or template not found.' };
        }

        await templateRef.delete();
        
        revalidatePath('/configuracoes');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting template:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}
