
import { initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { firebaseConfig } from './config';

/**
 * Initializes the Firebase Admin SDK, ensuring it's only done once.
 * This function should be called at the start of any server-side logic
 * that needs to interact with Firebase services.
 * It uses a robust initialization method that explicitly provides the project ID.
 */
export function initializeAdminApp(): App {
  // If the app is already initialized, return it.
  if (getApps().length) {
    return getApp();
  }

  // In Google Cloud environments (like App Hosting), the SDK can often discover
  // credentials automatically. However, explicitly passing the projectId
  // makes the initialization more robust and less prone to environment issues.
  try {
    console.log(`Initializing Firebase Admin SDK for project: ${firebaseConfig.projectId}...`);
    const adminApp = initializeApp({
      projectId: firebaseConfig.projectId,
    });
    console.log("Firebase Admin SDK initialized successfully.");
    return adminApp;
  } catch (error: any) {
    console.error(`!!! CRITICAL: Failed to initialize Firebase Admin SDK: ${error.message}`);
    // If initialization fails, the server-side functionality cannot proceed.
    throw new Error("Could not initialize Firebase Admin SDK. The server-side functionality will not work.");
  }
}
