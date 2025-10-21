'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
import type { WhatsappInstance, Template } from '@/lib/types';
import { revalidatePath } from 'next/cache';

interface CreateInstancePayload {
  userId: string;
  instanceName: string;
}

export async function createWhatsappInstance(payload: CreateInstancePayload): Promise<{ success: boolean; error?: string }> {
  const { userId, instanceName } = payload;
  
  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);
    
    const instanceRef = db.collection('whatsappInstances');

    const newInstance: Omit<WhatsappInstance, 'id'> = {
      userId,
      instanceName,
      isConnected: true,
    };
    
    await instanceRef.add(newInstance);

    revalidatePath('/configuracoes');
    revalidatePath('/inbox');
    
    console.log(`Successfully created instance "${instanceName}" for user "${userId}"`);
    return { success: true };
  } catch (error: any) {
    console.error(`Error in createWhatsappInstance for user ${userId}:`, error);
    return { success: false, error: error.message || 'An unknown error occurred while creating the instance.' };
  }
}

interface DeleteTemplatePayload {
  templateId: string;
}

export async function deleteTemplate(payload: DeleteTemplatePayload): Promise<{ success: boolean; error?: string }> {
  const { templateId } = payload;
  
  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);
    
    const templateRef = db.doc(`templates/${templateId}`);
    await templateRef.delete();

    revalidatePath('/configuracoes');
    revalidatePath('/inbox'); // Revalidate inbox to update template picker
    
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
  }
}
