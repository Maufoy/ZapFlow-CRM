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
    let db: FirebaseFirestore.Firestore;
    try {
        const adminApp = initializeAdminApp();
        db = getFirestore(adminApp);
    } catch (e: any) {
        return { success: false, error: `Server initialization failed: ${e.message}` };
    }

    try {
        const templatesRef = db.collection('users').doc(payload.userId).collection('templates');
        const snapshot = await templatesRef.orderBy('title').get();
        if (snapshot.empty) {
            return { success: true, templates: [] };
        }
        const templates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Template));
        return { success: true, templates };
    } catch (error: any) {
        console.error('Error getting templates:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}


export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  let db: FirebaseFirestore.Firestore;
  try {
    const adminApp = initializeAdminApp();
    db = getFirestore(adminApp);
  } catch (e: any) {
    console.error('Failed to initialize Firebase Admin in createTemplate.', e);
    return { success: false, error: `Server initialization failed: ${e.message}` };
  }

  try {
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
     let db: FirebaseFirestore.Firestore;
     try {
        const adminApp = initializeAdminApp();
        db = getFirestore(adminApp);
     } catch (e: any) {
        return { success: false, error: `Server initialization failed: ${e.message}` };
     }

    try {
        const templateRef = db.collection('users').doc(payload.userId).collection('templates').doc(payload.templateId);
        await templateRef.delete();
        
        revalidatePath('/configuracoes');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting template:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}

    