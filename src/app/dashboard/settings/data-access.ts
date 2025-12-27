
'use server';

import { getFirestore, collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { UserProfile, MessageLog, Vendor } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getCurrentUser() {
    const auth = getAuth(firebaseApp);
    await auth.authStateReady();
    return auth.currentUser;
}

export async function getSettingsData() {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const user = await getCurrentUser();

    if (!user) {
        return { initialProfile: null, activityLogs: [], vendors: [] };
    }
    const uid = user.uid;
    
    const profileRef = doc(firestore, 'users', uid);
    const logsQuery = query(collection(firestore, 'messageLogs'), where('ownerUid', '==', uid));
    const vendorsQuery = query(collection(firestore, `users/${uid}/vendors`));

    const [profileSnap, logsSnap, vendorsSnap] = await Promise.all([
        getDoc(profileRef),
        getDocs(logsQuery),
        getDocs(vendorsQuery),
    ]);

    const initialProfile = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
    const activityLogs = logsSnap.docs.map(d => ({ id: d.id, ...d.data() } as MessageLog));
    const vendors = vendorsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Vendor));

    return { initialProfile, activityLogs, vendors };
}
