'use client';
import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';

// This is a client component that will listen for Firestore permission errors
// and throw them to be caught by Next.js's error overlay in development.
export function FirebaseErrorListener() {
  useEffect(() => {
    const handleError = (error: Error) => {
      // In a production environment, you might want to log this to a service
      // like Sentry, but in development, we'll just throw it to get the overlay.
      if (process.env.NODE_ENV === 'development') {
        setTimeout(() => {
            throw error;
        }, 0)
      }
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.removeListener('permission-error', handleError);
    };
  }, []);

  return null;
}
