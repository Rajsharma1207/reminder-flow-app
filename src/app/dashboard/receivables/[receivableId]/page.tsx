
'use server';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { firebaseApp } from '@/firebase/config';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import type { Receivable } from '@/lib/types';
import ReceivableDetailClient from './ReceivableDetailClient';

async function getReceivable(receivableId: string, uid: string): Promise<Receivable | null> {
    const firestore = getFirestore(firebaseApp);
    const receivableRef = doc(firestore, 'receivables', receivableId);
    const receivableSnap = await getDoc(receivableRef);

    if (!receivableSnap.exists() || receivableSnap.data().ownerUid !== uid) {
        return null;
    }

    return { id: receivableSnap.id, ...receivableSnap.data() } as Receivable;
}


export default async function ReceivableDetailPage({ params }: { params: { receivableId: string } }) {
  const { receivableId } = params;
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  if (!user) {
    // This case should be handled by middleware or layout, but as a safeguard:
    return notFound();
  }

  const receivable = await getReceivable(receivableId, user.uid);
  
  if (!receivable) {
      notFound();
  }

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/receivables">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Accounting Hub
          </Link>
        </Button>
      </header>
       <Suspense fallback={<div>Loading details...</div>}>
          <ReceivableDetailClient receivable={receivable} />
       </Suspense>
    </div>
  );
}
