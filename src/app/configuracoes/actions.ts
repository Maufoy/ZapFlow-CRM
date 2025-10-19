'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore, collection, addDoc, doc, writeBatch, getDocs, query, deleteDoc, where } from 'firebase-admin/firestore';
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

export async function restoreDefaultTemplates(userId: string): Promise<{ success: boolean; error?: string }> {
  if (!userId) {
    return { success: false, error: "User ID is required." };
  }
  
  const defaultTemplates = [
      { title: 'Saudação Inicial', body: 'Olá! Obrigado por entrar em contato com a nossa empresa. Como posso te ajudar hoje?', category: 'Boas-vindas' },
      { title: 'Follow-up (Pós-Contato)', body: 'Olá, [Nome do Cliente]! Passando para saber se você teve um momento para pensar sobre a nossa conversa. Há algo mais em que eu possa ajudar?', category: 'Follow-up' },
      { title: 'Apresentação de Produto/Serviço', body: 'Conforme conversamos, aqui estão mais detalhes sobre nosso [Produto/Serviço]. Ele pode te ajudar a [Benefício Principal]. Gostaria de agendar uma breve demonstração?', category: 'Apresentação' },
      { title: 'Confirmação de Agendamento', body: 'Olá! Este é um lembrete amigável da sua reunião conosco amanhã, dia [Data], às [Hora]. Estamos ansiosos para falar com você!', category: 'Agendamento' },
      { title: 'Agradecimento', body: 'Muito obrigado pelo seu tempo e interesse. Se tiver mais alguma dúvida, estou à sua disposição.', category: 'Encerramento' },
  ];

  try {
    const adminApp = initializeAdminApp();
    const db = getFirestore(adminApp);
    const templatesRef = collection(db, 'templates');
    
    // 1. Fetch all templates for the user
    const existingTemplatesQuery = query(templatesRef, where('userId', '==', userId));
    const existingTemplatesSnapshot = await getDocs(existingTemplatesQuery);
    
    // 2. Create a set of existing titles for quick lookup
    const existingTitles = new Set(existingTemplatesSnapshot.docs.map(d => d.data().title));
    
    // 3. Prepare a batch write
    const batch = writeBatch(db);

    // 4. Iterate default templates and add only the ones that don't exist
    defaultTemplates.forEach(template => {
        if (!existingTitles.has(template.title)) {
            const newTemplateRef = doc(templatesRef);
            batch.set(newTemplateRef, { ...template, userId });
        }
    });

    // 5. Commit the batch
    await batch.commit();

    // Revalidate paths to update the UI
    revalidatePath('/configuracoes');
    revalidatePath('/inbox');

    return { success: true };
  } catch (error: any) {
    console.error('Error restoring default templates:', error);
    return { success: false, error: error.message || "An unknown error occurred while restoring templates." };
  }
}
