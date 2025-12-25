'use client';

import { useEffect, type ReactNode } from 'react';
import { initializeFirebase } from './index';
import { getAuth, getRedirectResult } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

export function FirebaseClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  const app = initializeFirebase();
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  useEffect(() => {
    const handleRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user) {
            const user = result.user;
            const ref = doc(firestore, `users/${user.uid}`);
            const snap = await getDoc(ref);

            if (!snap.exists()) {
            await setDoc(ref, {
                uid: user.uid,
                email: user.email,
                displayName:
                user.displayName || user.email?.split('@')[0] || 'User',
                photoURL: user.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`,
                providerId: user.providerData[0]?.providerId,
                createdAt: serverTimestamp(),
            });
            }
        }
      } catch (error) {
          // This can happen if the user clicks the sign-in button multiple times
          // before the redirect is complete. It's safe to ignore in most cases.
          console.error("Error handling redirect result:", error);
      }
    };

    handleRedirect();
  }, [auth, firestore]);

  return (
    <>
        {children}
        <FirebaseErrorListener />
    </>
  );
}
