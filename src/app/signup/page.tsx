'use client';
import { SignupForm } from '@/components/auth/SignupForm';
import { AppIcon } from '@/components/icons/AppIcon';

export default function SignupPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8 flex items-center justify-center gap-2">
            <AppIcon className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-headline font-bold text-foreground">
                ReminderFlow
            </h1>
        </div>
        <SignupForm />
      </div>
    </main>
  );
}
