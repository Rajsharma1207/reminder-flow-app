
'use server';
import React, { Suspense } from 'react';
import LedgerPageClient from './LedgerPageClient';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

function LedgerSkeleton() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Vendor Statements</CardTitle>
                <CardDescription>
                Click on a vendor to see their detailed transaction history.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Total Inflow</TableHead>
                            <TableHead>Total Outflow</TableHead>
                            <TableHead>Net Position</TableHead>
                            <TableHead className="w-[80px] text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                <div className="flex items-center justify-center">
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Loading vendor statements...
                                </div>
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

async function getLedgerData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
    
    const receivablesQuery = query(collection(firestore, `receivables`), where('ownerUid', '==', uid));
    const paymentsQuery = query(collection(firestore, 'payments'), where('ownerUid', '==', uid));
    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));

    const [receivablesSnap, paymentsSnap, vendorsSnap] = await Promise.all([
        getDocs(receivablesQuery),
        getDocs(paymentsQuery),
        getDocs(vendorsQuery)
    ]);
    
    const receivables = receivablesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Receivable[];
    const payments = paymentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Payment[];
    const vendors = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];

    return { receivables, payments, vendors };
}

export default async function LedgerPage() {
    const auth = getAuth(firebaseApp);
    const user = auth.currentUser;

    if (!user) {
        // This should be handled by layout protection, but as a safeguard.
        return <LedgerSkeleton />;
    }

    const { receivables, payments, vendors } = await getLedgerData(user.uid);
    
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
