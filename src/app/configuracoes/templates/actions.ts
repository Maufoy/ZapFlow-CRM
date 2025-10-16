'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import type { Template } from '@/lib/types';

interface TemplatePayload {
  title: string;
  body: string;
  category: string; // For now, we'll use category name directly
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
    const templatesRef = db.collection('templates');
    
    // In a real app, you might want to find or create a category doc and get its ID.
    // For now, we'll store the category name directly.
    const newTemplate: Omit<Template, 'id'> = {
      title: payload.title,
      body: payload.body,
      category: payload.category || 'Geral',
    };

    await templatesRef.add(newTemplate);
    
    // Revalidate the path to show the new template in the list
    revalidatePath('/configuracoes');

    return { success: true };
  } catch (error: any) {
    console.error('Error creating template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
  }
}

export async function deleteTemplate(id: string): Promise<{ success: boolean; error?: string }> {
     let db: FirebaseFirestore.Firestore;
     try {
        const adminApp = initializeAdminApp();
        db = getFirestore(adminApp);
     } catch (e: any) {
        return { success: false, error: `Server initialization failed: ${e.message}` };
     }

    try {
        const templateRef = db.collection('templates').doc(id);
        await templateRef.delete();
        
        revalidatePath('/configuracoes');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting template:', error);
        return { success: false, error: error.message || 'An unknown error occurred.' };
    }
}
