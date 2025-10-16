'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, query, collection, where, getDocs, orderBy, doc, addDoc } from 'firebase-admin/firestore'; // Adicionado 'doc' e 'addDoc'
import { revalidatePath } from 'next/cache';
import type { Template } from '@/lib/types';

interface TemplatePayload {
  userId: string;
  title: string;
  body: string;
  category: string;
}

interface GetTemplatesPayload {
    userId: string;
}

interface DeletePayload {
    userId: string;
    templateId: string;
}

export async function getTemplates(payload: GetTemplatesPayload): Promise<{ success: boolean; templates?: Template[]; error?: string }> {
    try {
        const adminApp = initializeAdminApp();
        const db = getFirestore(adminApp);
        
        const templatesRef = collection(db, 'templates');
        const q = query(templatesRef, where('userId', '==', payload.userId), orderBy('title'));

        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
            return { success: true, templates: [] };
        }
        
        const templates = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title || 'Template sem título', 
                body: data.body || '',
                category: data.category || '',
                userId: data.userId,
            } as Template;
        });

        return { success: true, templates };
    } catch (error: any) {
        console.error('Error getting templates:', error);
        return { success: false, error: 'Failed to fetch' };
    }
}


export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);

    const templatesRef = collection(db, 'templates');
    
    const newTemplate: Omit<Template, 'id'> = {
      title: payload.title,
      body: payload.body,
      category: payload.category || '', // Save as empty string if not provided
      userId: payload.userId,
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
