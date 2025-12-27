
'use server';
import React, { Suspense } from 'react';
import LedgerPageClient from './LedgerPageClient';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { getLedgerData } from './data-access';

function LedgerSkeleton() {
    // A more detailed skeleton can be defined in the client component
    // and exported if needed, but a simple one is fine here.
    return <div>Loading ledger...</div>
}

export default async function LedgerPage() {
    const { receivables, payments, vendors } = await getLedgerData();
    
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
                <Button asChild>
                    <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
                </Button>
            </header>
            <main>
                <Suspense fallback={<LedgerSkeleton />}>
                    <LedgerPageClient receivables={receivables} vendors={vendors} payments={payments} />
                </Suspense>
            </main>
        </div>
    );
}

