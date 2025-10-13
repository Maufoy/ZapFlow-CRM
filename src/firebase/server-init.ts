'use server';

import { initializeApp, getApps, App, cert } from 'firebase-admin/app';
import { firebaseConfig } from './config';

let adminApp: App;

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

  // When running in a Google Cloud environment, the SDK can automatically
  // discover the project ID and credentials.
  try {
    adminApp = initializeApp({
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
    });
    return adminApp;
  } catch (e) {
    console.error("Automatic admin initialization failed. This is expected outside of a Google Cloud environment.", e);
    // This fallback is for local development or environments where
    // Application Default Credentials are not available.
    // It's less ideal and might cause issues in some setups.
    console.log("Attempting fallback initialization with projectId.");
     adminApp = initializeApp({
      projectId: firebaseConfig.projectId,
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
    });
    return adminApp;
  }
}
