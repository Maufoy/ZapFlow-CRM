import { initializeApp, getApps, App, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { firebaseConfig } from './config';

let app: App;
let db: FirebaseFirestore.Firestore;

// Use a function to dynamically get service account from environment variables
function getServiceAccount() {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccount) {
    // In a local dev environment, you can use a default or throw an error
    // For Firebase Studio/Workstations, this variable should be set.
    console.warn(
      'FIREBASE_SERVICE_ACCOUNT env var not set. Firebase Admin SDK might not initialize.'
    );
    // Fallback for local development if you have a file
    try {
        return require('../../../serviceAccountKey.json');
    } catch (e) {
        // console.error("Could not find serviceAccountKey.json for local fallback.");
        return undefined;
    }
  }
  return JSON.parse(serviceAccount);
}


export async function initializeServerApp() {
  if (getApps().length === 0) {
    const serviceAccount = getServiceAccount();
    
    app = initializeApp({
      // Use cert for service account auth
      credential: serviceAccount ? cert(serviceAccount) : undefined,
      // You might still need databaseURL if not in a standard GCP env
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
      projectId: firebaseConfig.projectId,
    });
    db = getFirestore(app);
  } else {
    // If already initialized, get the existing app and Firestore instance
    app = getApps()[0];
    db = getFirestore(app);
  }
  return { app, db };
}
