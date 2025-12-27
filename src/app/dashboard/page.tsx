
'use server';
import { Suspense } from 'react';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import DashboardPageClient from './DashboardPageClient';
import { DashboardSkeleton } from './DashboardPageClient';
import { unstable_noStore as noStore } from 'next/cache';
import { getFirestore, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import type { Receivable, Vendor, Payment, MessageLog } from '@/lib/types';


async function getDashboardData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
    
    const receivablesQuery = query(collection(firestore, `receivables`), where('ownerUid', '==', uid));
    const allPaymentsQuery = query(collection(firestore, 'payments'), where('ownerUid', '==', uid));
    const messageLogsQuery = query(
        collection(firestore, `messageLogs`), 
        where('ownerUid', '==', uid), 
        orderBy('sentAt', 'desc'), 
        limit(5)
    );
    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));

    const [receivablesSnap, allPaymentsSnap, messageLogsSnap, vendorsSnap] = await Promise.all([
        getDocs(receivablesQuery),
        getDocs(allPaymentsQuery),
        getDocs(messageLogsQuery),
        getDocs(vendorsQuery)
    ]);
    
    const receivables = receivablesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Receivable[];
    const allPayments = allPaymentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Payment[];
    const messageLogs = messageLogsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as MessageLog[];
    const vendors = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];

    const vendorsMap = vendors.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>);

    const recentActivity = messageLogs.map(log => ({
      ...log,
      vendor: vendorsMap[log.vendorId]
    }));

    return { receivables, allPayments, vendors, recentActivity };
}

export default async function DashboardPage() {
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  if (!user) {
    // This should be handled by layout protection, but as a safeguard.
    return <DashboardSkeleton />;
  }

  const { receivables, allPayments, vendors, recentActivity } = await getDashboardData(user.uid);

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

