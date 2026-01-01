
'use client';

import { useEffect, type ReactNode, useMemo } from 'react';
import { initializeFirebase } from './index';
import { getAuth } from 'firebase/auth';
import { getMessaging, getToken } from 'firebase/messaging';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getFirestore } from 'firebase/firestore';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

export function FirebaseClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  const app = useMemo(() => initializeFirebase(), []);
  const auth = useMemo(() => getAuth(app), [app]);
  const firestore = useMemo(() => getFirestore(app), [app]);

  useEffect(() => {
    // Initialize App Check
    if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) {
        try {
            const appCheck = initializeAppCheck(app, {
                provider: new ReCaptchaV3Provider(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY),
                isTokenAutoRefreshEnabled: true
            });
            console.log('Firebase App Check initialized.');
        } catch (e) {
            console.error("Failed to initialize Firebase App Check", e);
        }
    } else {
        console.warn('Firebase App Check not initialized. NEXT_PUBLIC_RECAPTCHA_SITE_KEY is not set.');
    }

    const setupMessaging = async () => {
        if (typeof window === 'undefined' || !('Notification' in window)) return;
        
        if (Notification.permission === 'denied') {
            console.log('Notification permission has been blocked. FCM will not be initialized.');
            return;
        }
        
        const vapidKey = process.env.NEXT_PUBLIC_FCM_VAPID_KEY;
        if (!vapidKey) {
            console.warn('Firebase Messaging: VAPID key is not set. Push notifications will not work. Please set NEXT_PUBLIC_FCM_VAPID_KEY.');
            return;
        }

        if ('serviceWorker' in navigator) {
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
                console.error('An error occurred while retrieving FCM token. ', err);
            }
        }
    }


    setupMessaging();

  }, [app]);

  return (
    <>
        {children}
        <FirebaseErrorListener />
    </>
  );
}
