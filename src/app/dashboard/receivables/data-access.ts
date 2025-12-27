
'use server';

import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}


export async function getReceivablesData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { receivables: [], vendors: [] };
    }
    const uid = user.uid;
    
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
