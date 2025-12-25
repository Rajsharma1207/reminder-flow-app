
'use client';

import { initializeApp, getApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

// Initialize Firebase
// We use a function to avoid initializing the app multiple times.
let firebaseApp: FirebaseApp;
export const initializeFirebase = () => {
  if (!getApps().length) {
    firebaseApp = initializeApp(firebaseConfig);
  } else {
    firebaseApp = getApp();
  }
  return firebaseApp;
};

// Export hooks and providers
export * from './provider';
export * from './hooks/useFirebase';
export * from './hooks/useUser';
export * from './hooks/useUserProfile';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
