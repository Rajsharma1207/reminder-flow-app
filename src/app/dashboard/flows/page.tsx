
'use server';
import { PlusCircle, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import Link from 'next/link';
import { Suspense } from 'react';
import FlowList from './FlowList';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Automation } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

function FlowSkeleton() {
    return (
        <div className="text-center py-12 text-muted-foreground">
            <Workflow className="mx-auto h-12 w-12 mb-4 animate-pulse" />
            <h3 className="text-lg font-semibold text-foreground">Loading Automations...</h3>
            <p>Please wait while we fetch your templates.</p>
        </div>
    )
}

async function getAutomations(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
    const automationsQuery = query(collection(firestore, 'automations'), where('ownerUid', '==', uid));
    const automationsSnap = await getDocs(automationsQuery);
    const automations = automationsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Automation[];
    return automations;
}


export default async function AutomationsPage() {
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  if (!user) {
      return <FlowSkeleton />;
  }

  const automations = await getAutomations(user.uid);

  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Automation Templates
            </h1>
            <p className="text-muted-foreground">
            Create and manage your reusable reminder templates.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Template</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Templates</CardTitle>
                <CardDescription>
                These templates can be attached to receivables to send automated reminders.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Suspense fallback={<FlowSkeleton />}>
                    <FlowList initialAutomations={automations} />
                </Suspense>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
