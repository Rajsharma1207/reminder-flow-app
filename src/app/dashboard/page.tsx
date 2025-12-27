
'use server';
import { Suspense } from 'react';
import DashboardPageClient, { DashboardSkeleton } from './DashboardPageClient';
import { getDashboardData } from './data-access';

export default async function DashboardPage() {
  const { user, receivables, allPayments, vendors, recentActivity } = await getDashboardData();
  
  if (!user) {
      // This case is primarily handled by the layout's client-side redirect,
      // but it's a safeguard for server-side rendering.
      return <DashboardSkeleton />;
  }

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
          <DashboardPageClient 
            receivables={receivables}
            allPayments={allPayments}
            vendors={vendors}
            recentActivity={recentActivity}
          />
        </Suspense>
      </main>
    </div>
  );
}
