
'use client';

import { initializeApp, getApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

// This function initializes and returns the Firebase app instance.
// It ensures that the app is initialized only once.
export const initializeFirebase = (): FirebaseApp => {
  if (getApps().length) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
};

// Export hooks and providers
export * from './provider';
export * from './hooks/useFirebase';
export * from './hooks/useUser';
export * from './hooks/useUserProfile';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
