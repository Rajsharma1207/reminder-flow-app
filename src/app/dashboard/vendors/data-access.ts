
'use server';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Vendor, Automation } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}

export async function getVendorData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { vendors: [], automations: [] };
    }
    const uid = user.uid;

    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));
    const automationsQuery = query(collection(firestore, 'automations'), where('ownerUid', '==', uid));

    const [vendorsSnap, automationsSnap] = await Promise.all([
        getDocs(vendorsQuery),
        getDocs(automationsQuery)
    ]);

    const vendors = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Vendor[];
    const automations = automationsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Automation[];

    return { vendors, automations };
}
