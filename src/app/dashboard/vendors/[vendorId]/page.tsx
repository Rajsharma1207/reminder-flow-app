'use server';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ChevronLeft
} from 'lucide-react';
import type { Vendor, Receivable, Payment } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import { unstable_noStore as noStore } from 'next/cache';
import VendorDetailClient from './VendorDetailClient';

async function getVendorData(uid: string, vendorId: string) {
  noStore();
  const firestore = getFirestore(firebaseApp);
  
  const vendorRef = doc(firestore, `users/${uid}/vendors`, vendorId);
  const vendorSnap = await getDoc(vendorRef);

  if (!vendorSnap.exists()) {
    return null;
  }
  
  const vendor = { id: vendorSnap.id, ...vendorSnap.data() } as Vendor;
  
  const receivablesQuery = query(
    collection(firestore, 'receivables'),
    where('ownerUid', '==', uid),
    where('vendorId', '==', vendorId)
  );
  
  const receivablesSnap = await getDocs(receivablesQuery);
  const allReceivables = receivablesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Receivable));

  const receivableIds = allReceivables.map(r => r.id);
  let allPayments: Payment[] = [];

  if (receivableIds.length > 0) {
    const chunks = [];
    for (let i = 0; i < receivableIds.length; i += 30) {
      chunks.push(receivableIds.slice(i, i + 30));
    }
    const paymentPromises = chunks.map(chunk => 
      getDocs(query(collection(firestore, 'payments'), where('receivableId', 'in', chunk)))
    );
    const paymentSnaps = await Promise.all(paymentPromises);
    allPayments = paymentSnaps.flatMap(snap => snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment)));
  }

  return { vendor, allReceivables, allPayments };
}


export default async function VendorDetailPage({ params }: { params: { vendorId: string } }) {
  const { vendorId } = params;
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  if (!user) {
    notFound();
  }

  const data = await getVendorData(user.uid, vendorId);
  
  if (!data) {
    notFound();
  }
  
  const { vendor, allReceivables, allPayments } = data;

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/ledger">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Vendor Ledger
          </Link>
        </Button>
      </header>
      <main className="flex flex-col gap-8">
        <Suspense fallback={<div>Loading...</div>}>
            <VendorDetailClient 
                vendor={vendor} 
                allReceivables={allReceivables} 
                allPayments={allPayments} 
            />
        </Suspense>
      </main>
    </div>
  );
}
