'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, collection, addDoc, doc } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import type { Template } from '@/lib/types';
// A Server Action agora espera o userId no payload.
interface TemplatePayload {
  userId: string;
  title: string;
  body: string;
  category: string;
}

interface DeletePayload {
    userId: string;
    templateId: string;
}

export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  // 1. Verifica se o userId foi fornecido.
  if (!payload.userId) {
    return { success: false, error: 'Authentication required.' };
  }

  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);
    const templatesRef = collection(db, 'templates');
    
    // 2. Usa o userId vindo do payload.
    const newTemplate: Omit<Template, 'id'> = {
      title: payload.title,
      body: payload.body,
      category: payload.category || '',
      userId: payload.userId,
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
