import { initializeApp, getApps, App, cert } from 'firebase-admin/app';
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
    // No credential is passed, relying on Application Default Credentials
    // This is the standard practice for server-side Google Cloud environments.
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
