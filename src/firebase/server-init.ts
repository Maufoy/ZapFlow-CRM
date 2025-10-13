import { initializeApp, getApps, App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

let app: App;
let db: FirebaseFirestore.Firestore;

/**
 * Initializes the Firebase Admin SDK, reusing the existing instance if available.
 * In a secure server environment (like Google Cloud Functions, App Engine, or Cloud Run),
 * calling initializeApp() without arguments allows the SDK to automatically
 * discover service account credentials.
 */
export async function initializeServerApp() {
  if (getApps().length === 0) {
    // No credential is passed, relying on Application Default Credentials.
    // This is the standard practice for server-side Google Cloud environments.
    app = initializeApp();
    db = getFirestore(app);
  } else {
    // If already initialized, get the existing app and Firestore instance
    app = getApps()[0];
    db = getFirestore(app);
  }
  return { app, db };
}
