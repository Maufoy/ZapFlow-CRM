'use server';

import { initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { firebaseConfig } from './config';

/**
 * Initializes the Firebase Admin SDK, ensuring it's only done once.
 * This function should be called at the start of any server-side logic
 * that needs to interact with Firebase services.
 * It uses the simplest initialization method recommended for Google Cloud environments.
 */
export function initializeAdminApp(): App {
  // If the app is already initialized, return it.
  if (getApps().length) {
    return getApp();
  }

  // In Google Cloud environments (like App Hosting), the SDK can discover
  // credentials and other configuration automatically.
  // We only need to provide the project ID.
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
