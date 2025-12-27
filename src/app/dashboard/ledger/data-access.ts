
'use server';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}


export async function getLedgerData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { receivables: [], payments: [], vendors: [] };
    }
    const uid = user.uid;
    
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
