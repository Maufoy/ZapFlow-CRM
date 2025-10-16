'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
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
        
        // Remove orderBy from the query to make it more robust
        const templatesRef = db.collection('users').doc(payload.userId).collection('templates');
        const snapshot = await templatesRef.get();
        
        if (snapshot.empty) {
            return { success: true, templates: [] };
        }
        
        const templates = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title || 'Template sem título', // Provide a default title
                body: data.body || '',
                category: data.category || '', // Default to empty string if category is missing
            } as Template;
        });
        
        // Sort in code to handle missing fields gracefully
        templates.sort((a, b) => a.title.localeCompare(b.title));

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

    const templatesRef = db.collection('users').doc(payload.userId).collection('templates');
    
    const newTemplate: Omit<Template, 'id'> = {
      title: payload.title,
      body: payload.body,
      category: payload.category || '', // Save as empty string if not provided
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

        const templateRef = db.collection('users').doc(payload.userId).collection('templates').doc(payload.templateId);
        await templateRef.delete();
        
        revalidatePath('/configuracoes');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting template:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}
