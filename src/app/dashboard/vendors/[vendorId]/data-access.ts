
'use server';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Vendor, Receivable, Payment } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}


export async function getVendorDetailPageData(vendorId: string) {
  noStore();
  const firestore = getFirestore(firebaseApp);
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }
  const uid = user.uid;
  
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
    // Firestore 'in' queries support up to 30 elements in the array.
    // To handle more, we need to chunk the requests.
    const chunks = [];
    for (let i = 0; i < receivableIds.length; i += 30) {
      chunks.push(receivableIds.slice(i, i + 30));
    }
    
    const paymentPromises = chunks.map(chunk => 
      getDocs(query(collection(firestore, 'payments'), where('receivableId', 'in', chunk), where('ownerUid', '==', uid)))
    );

    const paymentSnaps = await Promise.all(paymentPromises);
    allPayments = paymentSnaps.flatMap(snap => snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment)));
  }

  return { vendor, allReceivables, allPayments };
}
