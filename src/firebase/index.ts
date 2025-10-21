'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  storage: FirebaseStorage;
}

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): FirebaseServices {
  let firebaseApp: FirebaseApp;
  if (!getApps().length) {
    // A inicialização não aconteceu ainda
    try {
      // Tenta inicializar via variáveis de ambiente do Firebase App Hosting
      console.log("Attempting automatic Firebase initialization...");
      firebaseApp = initializeApp();
      console.log("Automatic Firebase initialization successful.");
    } catch (e) {
      if (process.env.NODE_ENV === "production") {
        console.warn('Automatic initialization failed. Falling back to firebase config object.', e);
      }
      console.log("Fallback to manual Firebase config initialization...");
      firebaseApp = initializeApp(firebaseConfig);
      console.log("Manual Firebase initialization successful.");
    }
  } else {
    // Recupera a app já inicializada
    firebaseApp = getApp();
  }

  const auth = getAuth(firebaseApp);
  const firestore = getFirestore(firebaseApp);
  const storage = getStorage(firebaseApp);
  
  return { firebaseApp, auth, firestore, storage };
}


export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
export * from './mutations';
