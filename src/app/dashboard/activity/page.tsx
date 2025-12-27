
'use server';
import { Suspense } from 'react';
import ActivityPageClient, { ActivitySkeleton } from './ActivityPageClient';
import { getActivityData } from './data-access';

export default async function ActivityPage() {
    const { receivables, allPayments, messageLogs, vendors } = await getActivityData();
    
    return (
        <div className="flex w-full flex-col">
            <header className="mb-8">
                <h1 className="text-3xl font-bold font-headline tracking-tight">All Activity</h1>
                <p className="text-muted-foreground">A unified log of all receivables, payments, and messages.</p>
            </header>
            <main>
                <Suspense fallback={<ActivitySkeleton />}>
                    <ActivityPageClient 
                        receivables={receivables}
                        allPayments={allPayments}
                        messageLogs={messageLogs}
                        vendors={vendors}
                    />
                </Suspense>
            </main>
        </div>
    )
}
