'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, collection, addDoc, doc, deleteDoc } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import type { Template } from '@/lib/types';
import { getServerSession } from '@/lib/get-server-session';

interface TemplatePayload {
  title: string;
  body: string;
  category: string;
  userId: string;
}

interface DeletePayload {
    templateId: string;
}

export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  const { userId, title, body, category } = payload;
  
  if (!userId) {
    return { success: false, error: 'Authentication required.' };
  }
   if (!title.trim() || !body.trim()) {
    return { success: false, error: 'Título e mensagem são obrigatórios.' };
  }

  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);
    
    const templatesRef = collection(db, 'templates');
    
    const newTemplate: Omit<Template, 'id'> = {
      title: title,
      body: body,
      category: category || '',
      userId: userId,
    };

    await addDoc(templatesRef, newTemplate);
    
    revalidatePath('/configuracoes');

    return { success: true };
  } catch (error: any) {
    console.error('Error creating template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
  }
}

export async function deleteTemplate(payload: DeletePayload): Promise<{ success: boolean; error?: string }> {
    const session = await getServerSession();
    if (!session?.user?.uid) {
        return { success: false, error: 'Authentication required.' };
    }
    const userId = session.user.uid;

    try {
        const adminApp = initializeAdminApp();
        const db = getFirestore(adminApp);

        const templateRef = doc(db, 'templates', payload.templateId);
        const templateDoc = await templateRef.get();

        if (!templateDoc.exists()) {
           return { success: false, error: 'Template not found.' };
        }
        
        if (templateDoc.data()?.userId !== userId) {
            return { success: false, error: 'Permission denied.' };
        }

        await deleteDoc(templateRef);
        
        revalidatePath('/configuracoes');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting template:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}
