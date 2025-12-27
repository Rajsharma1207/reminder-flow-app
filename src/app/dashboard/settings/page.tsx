
'use server';

import { Suspense } from "react";
import SettingsPageClient, { SettingsSkeleton } from "./SettingsPageClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { UserProfile, MessageLog, Vendor } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

async function getSettingsData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
    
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

export default async function SettingsPage() {
    const auth = getAuth(firebaseApp);
    const user = auth.currentUser;

    if (!user) {
        return <SettingsSkeleton />;
    }

    const { initialProfile, activityLogs, vendors } = await getSettingsData(user.uid);

    return (
        <div className="w-full max-w-4xl mx-auto pb-24">
            <header className="mb-8 flex items-center justify-between">
                <div className="flex-1">
                <h1 className="text-3xl font-bold font-headline tracking-tight">Account Settings</h1>
                <p className="text-muted-foreground">
                    Manage your account and application settings.
                </p>
                </div>
                <ThemeToggle />
            </header>

            <Suspense fallback={<SettingsSkeleton />}>
                <SettingsPageClient 
                    initialProfile={initialProfile}
                    activityLogs={activityLogs}
                    vendors={vendors}
                />
            </Suspense>
        </div>
    )
}
