
'use server';
import { Suspense } from 'react';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import DashboardPageClient from './DashboardPageClient';
import { DashboardSkeleton } from './DashboardPageClient';

export default async function DashboardPage() {
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-headline tracking-tight">
          Good morning, {user?.displayName || 'User'}!
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s your sales and reminder summary for today.
        </p>
      </header>
      <main className="flex flex-1 flex-col gap-4 md:gap-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardPageClient />
        </Suspense>
      </main>
    </div>
  );
}
