'use server';

import { initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { firebaseConfig } from './config';

let adminApp: App;

/**
 * Initializes the Firebase Admin SDK, ensuring it's only done once.
 * This function should be called at the start of any server-side logic
 * that needs to interact with Firebase services.
 */
export async function initializeAdminApp(): Promise<App> {
  // Se a app já estiver inicializada, retorna-a.
  if (getApps().length) {
    return getApp();
  }

  // A forma mais robusta em ambientes Google Cloud é inicializar com o Project ID e a Database URL.
  // O SDK irá descobrir as credenciais automaticamente.
  try {
    console.log(`Initializing Firebase Admin SDK for project: ${firebaseConfig.projectId}...`);
    adminApp = initializeApp({
      projectId: firebaseConfig.projectId,
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
    });
    console.log("Firebase Admin SDK initialized successfully.");
    return adminApp;
  } catch (error: any) {
    console.error(`!!! CRITICAL: Failed to initialize Firebase Admin SDK: ${error.message}`);
    // Se a inicialização falhar, não há como continuar.
    throw new Error("Could not initialize Firebase Admin SDK. The server-side functionality will not work.");
  }
}
