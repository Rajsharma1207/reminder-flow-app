
'use server';
import { Suspense } from 'react';
import ActivityPageClient, { ActivitySkeleton } from './ActivityPageClient';
import { getFirestore, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment, MessageLog } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getActivityData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);

    const receivablesQuery = query(collection(firestore, 'receivables'), where('ownerUid', '==', uid));
    const paymentsQuery = query(collection(firestore, 'payments'), where('ownerUid', '==', uid));
    const messageLogsQuery = query(collection(firestore, 'messageLogs'), where('ownerUid', '==', uid));
    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));

    const [receivablesSnap, paymentsSnap, messageLogsSnap, vendorsSnap] = await Promise.all([
        getDocs(receivablesQuery),
        getDocs(paymentsQuery),
        getDocs(messageLogsQuery),
        getDocs(vendorsQuery)
    ]);
    
    const receivables = receivablesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Receivable[];
    const allPayments = paymentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Payment[];
    const messageLogs = messageLogsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as MessageLog[];
    const vendors = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];

    return { receivables, allPayments, messageLogs, vendors };
}


export default async function ActivityPage() {
    const auth = getAuth(firebaseApp);
    const user = auth.currentUser;

    if (!user) {
        return <ActivitySkeleton />;
    }
    
    const { receivables, allPayments, messageLogs, vendors } = await getActivityData(user.uid);
    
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
