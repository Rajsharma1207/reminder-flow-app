
'use server';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';


async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}

export async function getReceivable(receivableId: string): Promise<Receivable | null> {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return null;
    }
    const uid = user.uid;
    
    const receivableRef = doc(firestore, 'receivables', receivableId);
    const receivableSnap = await getDoc(receivableRef);

    if (!receivableSnap.exists() || receivableSnap.data().ownerUid !== uid) {
        return null;
    }

    return { id: receivableSnap.id, ...receivableSnap.data() } as Receivable;
}
