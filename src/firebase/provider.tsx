
'use client';

import { useEffect, type ReactNode } from 'react';
import { initializeFirebase } from './index';
import { getAuth, getRedirectResult } from 'firebase/auth';
import { getMessaging, getToken } from 'firebase/messaging';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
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
    // Initialize App Check
    if (typeof window !== 'undefined') {
        const appCheck = initializeAppCheck(app, {
            provider: new ReCaptchaV3Provider('6Lcj_EwpAAAAAIWJ_5uT8W_G_ZzK_ZzK_ZzK_ZzK'), // Replace with your reCAPTCHA v3 site key
            isTokenAutoRefreshEnabled: true
        });
    }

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

    const setupMessaging = async () => {
        if (Notification.permission === 'denied') {
            console.log('Notification permission has been blocked. FCM will not be initialized.');
            return;
        }

        if ('serviceWorker' in navigator) {
            const vapidKey = 'BPA-82sNFk1rY_S5k-p8GgL9tZ7x7oY_7f8hJ6c_Z7h5gJ8rJ6l_Z7h5gJ8rJ6l_Z7h5gJ8rJ6l_Z7h5gJ8rJ';
            if (vapidKey.includes('BPA-82sNFk1rY_S5k-p8GgL9tZ7x7oY_7f8hJ6c_Z7h5gJ8rJ6l_Z7h5gJ8rJ6l_Z7h5gJ8rJ6l_Z7h5gJ8rJ')) {
                console.warn('Firebase Messaging: VAPID key is a placeholder. Push notifications will not work. Please replace it in src/firebase/provider.tsx.');
                return;
            }

            const messaging = getMessaging(app);
            try {
                const currentToken = await getToken(messaging, {
                    vapidKey: vapidKey, 
                });
                if (currentToken) {
                    console.log('FCM Token:', currentToken);
                    // You would typically send this token to your server to store it.
                } else {
                    console.log('No registration token available. Request permission to generate one.');
                }
            } catch (err) {
                console.error('An error occurred while retrieving token. ', err);
            }
        }
    }


    handleRedirect();
    setupMessaging();

  }, [app, auth, firestore]);

  return (
    <>
        {children}
        <FirebaseErrorListener />
    </>
  );
}
