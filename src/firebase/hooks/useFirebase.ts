'use client';

import { initializeFirebase } from '..';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export function useFirebase() {
  const app = initializeFirebase();
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  return { app, auth, firestore };
}
