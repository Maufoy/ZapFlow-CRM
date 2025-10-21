'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
import type { WhatsappInstance } from '@/lib/types';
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
