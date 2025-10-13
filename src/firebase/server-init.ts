import { initializeApp, getApps, App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { firebaseConfig } from './config';

let app: App;
let db: FirebaseFirestore.Firestore;

/**
 * Initializes the Firebase Admin SDK, reusing the existing instance if available.
 * In a secure server environment (like Google Cloud Functions, App Engine, or Cloud Run),
 * the SDK can automatically discover service account credentials.
 */
export async function initializeServerApp() {
  if (getApps().length === 0) {
    // No credential is passed, relying on Application Default Credentials.
    // Explicitly providing the projectId helps the SDK locate the project
    // and its associated services in a cloud environment.
    app = initializeApp({
      projectId: firebaseConfig.projectId,
      // The databaseURL is often necessary for the Realtime Database, but good to have for Firestore as well.
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
    });
    db = getFirestore(app);
  } else {
    // If already initialized, get the existing app and Firestore instance
    app = getApps()[0];
    db = getFirestore(app);
  }
  return { app, db };
}
