
'use server';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import ReceivablesList, { ReceivablesSkeleton } from './ReceivablesList';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getReceivablesData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
    
    const receivablesQuery = query(collection(firestore, `receivables`), where('ownerUid', '==', uid));
    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));

    const [receivablesSnap, vendorsSnap] = await Promise.all([
        getDocs(receivablesQuery),
        getDocs(vendorsQuery)
    ]);
    
    const receivables = receivablesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Receivable[];
    const vendors = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];

    return { receivables, vendors };
}

export default async function ReceivablesPage() {
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  if (!user) {
    // This should be handled by layout protection, but as a safeguard.
    return <ReceivablesSkeleton />;
  }

  const { receivables, vendors } = await getReceivablesData(user.uid);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Accounting Hub
            </h1>
            <p className="text-muted-foreground">
            A unified view of all your receivables and payables.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>All Transactions</CardTitle>
                <CardDescription>
                Browse, search, and manage every receivable and payable.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Suspense fallback={<ReceivablesSkeleton />}>
                    <ReceivablesList receivables={receivables} vendors={vendors} />
                </Suspense>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}

    