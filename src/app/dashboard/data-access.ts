
'use server'
import { getFirestore, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment, MessageLog, UserProfile } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

// This function is called by a Server Component, so it's safe to use `getAuth`.
// However, `getAuth().currentUser` is NOT reliable on the server.
// We must initialize the app and then get the auth state.
// A better long-term solution would be a proper server-side session management.
async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    // This is a workaround. In a real app, you'd have a proper session check.
    // We rely on the client-side redirect in the layout for security.
    await auth.authStateReady();
    return auth.currentUser;
}


export async function getDashboardData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { user: null, receivables: [], allPayments: [], vendors: [], recentActivity: [] };
    }
    const uid = user.uid;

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

    return { user, receivables, allPayments, vendors, recentActivity };
}
