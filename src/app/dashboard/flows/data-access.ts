
'use server';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Automation } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}


export async function getAutomations() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return [];
    }
    const uid = user.uid;

    const automationsQuery = query(collection(firestore, 'automations'), where('ownerUid', '==', uid));
    const automationsSnap = await getDocs(automationsQuery);
    const automations = automationsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Automation[];
    return automations;
}
