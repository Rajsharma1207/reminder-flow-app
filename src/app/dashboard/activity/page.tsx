
'use server';
import { Suspense } from 'react';
import ActivityPageClient, { ActivitySkeleton } from './ActivityPageClient';

export default async function ActivityPage() {
    
    return (
        <div className="flex w-full flex-col">
            <header className="mb-8">
                <h1 className="text-3xl font-bold font-headline tracking-tight">All Activity</h1>
                <p className="text-muted-foreground">A unified log of all receivables, payments, and messages.</p>
            </header>
            <main>
                <Suspense fallback={<ActivitySkeleton />}>
                    <ActivityPageClient />
                </Suspense>
            </main>
        </div>
    )
}
