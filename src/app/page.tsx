'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { SplashScreen } from '@/components/auth/SplashScreen';

export default function SplashPage() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      // After the splash screen duration, navigate based on auth state.
      if (!loading) {
        if (user) {
          router.replace('/dashboard');
        } else {
          router.replace('/login');
        }
      }
    }, 2500); // Splash screen duration (2.5 seconds)

    return () => clearTimeout(timer);
  }, [user, loading, router]);

  // While waiting for the timer or auth state, show the splash screen.
  return <SplashScreen />;
}
