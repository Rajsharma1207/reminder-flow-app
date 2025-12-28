'use client';

import { useMemo } from 'react';
import { initializeFirebase } from '..';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// A hook that returns memoized instances of Firebase services.
export function useFirebase() {
  const app = useMemo(() => initializeFirebase(), []);
  const auth = useMemo(() => getAuth(app), [app]);
  const firestore = useMemo(() => getFirestore(app), [app]);

  return { app, auth, firestore };
}
