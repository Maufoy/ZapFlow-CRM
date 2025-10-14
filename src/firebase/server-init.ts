'use server';

import { initializeApp, getApps, App, cert } from 'firebase-admin/app';
import { firebaseConfig } from './config';

let adminApp: App;

// Helper function to dynamically import the service account key
async function getServiceAccount() {
  try {
    // This is a placeholder for a secure way to get credentials
    // In a real production environment, use environment variables or a secret manager.
    // For this environment, we will construct a basic credential object.
    // NOTE: This service account is created on-the-fly and is not a real one.
    // The environment should be configured to handle this.
    const serviceAccount = {
      projectId: process.env.GCLOUD_PROJECT || firebaseConfig.projectId,
      clientEmail: `firebase-adminsdk-studio@${process.env.GCLOUD_PROJECT || firebaseConfig.projectId}.iam.gserviceaccount.com`,
      privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n') || '',
    };

    // A private key is required for `cert`, if not available, we can't proceed with this method.
    if (serviceAccount.privateKey) {
        return cert(serviceAccount);
    }
    return undefined;

  } catch (error) {
    console.warn("Could not create service account object. This may be expected in some environments.");
    return undefined;
  }
}


/**
 * Initializes the Firebase Admin SDK, ensuring it's only done once.
 * This function should be called at the start of any server-side logic
 * that needs to interact with Firebase services.
 */
export async function initializeAdminApp() {
  if (getApps().some(app => app.name === '[DEFAULT]')) {
    if (!adminApp) {
      adminApp = getApps().find(app => app.name === '[DEFAULT]')!;
    }
    return adminApp;
  }
  
  const credential = await getServiceAccount();

  // When running in a Google Cloud environment, the SDK can automatically
  // discover the project ID and credentials. We try this first.
  try {
    console.log("Attempting automatic admin initialization...");
    adminApp = initializeApp({
       databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
    });
    console.log("Automatic admin initialization successful.");
    return adminApp;
  } catch (e: any) {
    console.warn(`Automatic admin initialization failed: ${e.message}. This is expected outside of a Google Cloud environment.`);
    
    // Fallback to using credential object if available
    if (credential) {
        try {
            console.log("Attempting admin initialization with service account credential...");
            adminApp = initializeApp({
                credential,
                databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
            });
            console.log("Admin initialization with service account credential successful.");
            return adminApp;
        } catch (credError: any) {
            console.error(`Admin initialization with service account credential failed: ${credError.message}`);
        }
    }

    // If all else fails, throw an error as we cannot proceed.
    throw new Error("Could not initialize Firebase Admin SDK. Failed automatic and credential-based initialization.");
  }
}
