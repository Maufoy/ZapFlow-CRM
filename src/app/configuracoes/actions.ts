'use server';

import { initializeAdminApp } from '@/firebase/server-init';
import { getFirestore } from 'firebase-admin/firestore';
import type { WhatsappInstance } from '@/lib/types';

interface CreateInstancePayload {
  userId: string;
  instanceName: string;
}

export async function createWhatsappInstance(payload: CreateInstancePayload): Promise<{ success: boolean; error?: string }> {
  const { userId, instanceName } = payload;
  let db: FirebaseFirestore.Firestore;

  try {
    const adminApp = initializeAdminApp();
    db = getFirestore(adminApp);
  } catch (e: any) {
    console.error('Failed to initialize Firebase Admin in createWhatsappInstance.', e);
    return { success: false, error: `Server initialization failed: ${e.message}` };
  }

  try {
    const instanceRef = db.collection('users').doc(userId).collection('whatsappInstances').doc(instanceName);

    const newInstance: Omit<WhatsappInstance, 'id'> = {
      userId,
      instanceName,
      isConnected: true,
    };
    
    await instanceRef.set(newInstance, { merge: true });

    console.log(`Successfully created/updated instance "${instanceName}" for user "${userId}"`);
    return { success: true };
  } catch (error: any) {
    console.error(`Error in createWhatsappInstance for user ${userId}:`, error);
    return { success: false, error: error.message || 'An unknown error occurred while creating the instance.' };
  }
}
