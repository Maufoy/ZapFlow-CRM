
'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, collection, addDoc, doc, writeBatch, getDocs, query, deleteDoc } from 'firebase-admin/firestore';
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
    
    const instanceRef = collection(db, 'whatsappInstances');

    const newInstance: Omit<WhatsappInstance, 'id'> = {
      userId,
      instanceName,
      isConnected: true,
    };
    
    await addDoc(instanceRef, newInstance);

    revalidatePath('/configuracoes');
    revalidatePath('/inbox');
    
    console.log(`Successfully created instance "${instanceName}" for user "${userId}"`);
    return { success: true };
  } catch (error: any) {
    console.error(`Error in createWhatsappInstance for user ${userId}:`, error);
    return { success: false, error: error.message || 'An unknown error occurred while creating the instance.' };
  }
}


export async function restoreDefaultStages(userId: string): Promise<{ success: boolean; error?: string }> {
    if (!userId) {
        return { success: false, error: "User ID is required." };
    }

    const defaultStages = [
        { name: 'Novo', order: 0 },
        { name: 'Qualificação', order: 1 },
        { name: 'Negociação', order: 2 },
        { name: 'Ganho', order: 3 },
        { name: 'Perdido', order: 4 }
    ];

    try {
        const adminApp = initializeAdminApp();
        const db = getFirestore(adminApp);
        const batch = writeBatch(db);
        const stagesRef = collection(db, `users/${userId}/pipelineStages`);
        
        // Delete existing stages
        const q = query(stagesRef);
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
        
        // Add default stages
        defaultStages.forEach(stage => {
            const stageDoc = doc(stagesRef);
            batch.set(stageDoc, { ...stage, userId });
        });

        await batch.commit();
        revalidatePath('/pipeline');
        revalidatePath('/configuracoes');
        
        return { success: true };
    } catch (error: any) {
        console.error("Error restoring default stages:", error);
        return { success: false, error: error.message || "An unknown error occurred." };
    }
}

interface TemplatePayload {
  title: string;
  body: string;
  category?: string;
  userId: string;
}

export async function createTemplate(payload: TemplatePayload): Promise<{ success: boolean; error?: string }> {
  const { userId, title, body, category } = payload;
  
  if (!userId) {
    return { success: false, error: 'Authentication required.' };
  }
  if (!title || !body || title.trim() === '' || body.trim() === '') {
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
    revalidatePath('/inbox'); // Revalidate inbox to update template picker

    return { success: true };
  } catch (error: any) {
    console.error('Error creating template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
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
    
    const templateRef = doc(db, 'templates', templateId);
    await deleteDoc(templateRef);

    revalidatePath('/configuracoes');
    revalidatePath('/inbox'); // Revalidate inbox to update template picker
    
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting template:', error);
    return { success: false, error: error.message || 'An unknown error occurred.' };
  }
}
