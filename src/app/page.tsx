'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { SplashScreen } from '@/components/auth/SplashScreen';

export default function SplashPage() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    // If auth state is not loading, decide where to navigate.
    if (!loading) {
      if (user) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [user, loading, router]);

  // Show the splash screen while authentication is in progress.
  return <SplashScreen />;
}
