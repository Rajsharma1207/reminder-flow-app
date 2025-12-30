
'use server';
import React, { Suspense } from 'react';
import LedgerPageClient, { LedgerSkeleton } from './LedgerPageClient';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';

export default async function LedgerPage() {
    
    return (
        <div className="flex min-h-screen w-full flex-col">
            <header className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline tracking-tight">
                    Vendor Ledger
                    </h1>
                    <p className="text-muted-foreground">
                    A vendor-wise breakdown of all your inflows and outflows.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button asChild>
                        <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
                    </Button>
                </div>
            </header>
            <main>
                <Suspense fallback={<LedgerSkeleton />}>
                    <LedgerPageClient />
                </Suspense>
            </main>
        </div>
    );
}
