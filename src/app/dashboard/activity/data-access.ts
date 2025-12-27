
'use server';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment, MessageLog } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';


async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}

export async function getActivityData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { receivables: [], allPayments: [], messageLogs: [], vendors: [] };
    }
    const uid = user.uid;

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
