'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { AppIcon } from '@/components/icons/AppIcon';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const { user, loading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // If auth is done loading and we have a user, redirect to the dashboard.
    if (!loading && user) {
      router.push('/dashboard');
      return;
    }
  }, [user, loading, router, toast]);

  // While checking auth state, show a loading state.
  if (loading || user) {
    return (
       <div className="flex min-h-screen w-full items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-4">
            <AppIcon className="h-12 w-12 text-primary animate-pulse" />
             <Loader2 className="h-6 w-6 text-muted-foreground animate-spin" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
       </div>
    );
  }

  // If loading is complete and there's no user, show the login form.
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8 flex items-center justify-center gap-2">
            <AppIcon className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-headline font-bold text-foreground">
                ReminderFlow
            </h1>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
