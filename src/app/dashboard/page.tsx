
'use server';
import { Suspense } from 'react';
import DashboardPageClient, { DashboardSkeleton } from './DashboardPageClient';

export default async function DashboardPage() {
  // Data fetching is now handled on the client to correctly sync with auth state.
  // The server component's only job is to render the client boundary.
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-headline tracking-tight">
          Dashboard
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
