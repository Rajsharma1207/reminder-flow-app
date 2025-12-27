
'use server';
import { PlusCircle, Upload, Users, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Suspense } from 'react';
import VendorList from './VendorList';
import { AddVendorButton } from './AddVendorButton';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Vendor, Automation } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

function VendorPageSkeleton() {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
                 <Card key={i} className="shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                           <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
                            <div className="flex-1 space-y-2">
                                <div className="h-5 w-3/4 rounded-md bg-muted animate-pulse" />
                                <div className="h-4 w-1/2 rounded-md bg-muted animate-pulse" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}

async function getVendorData(uid: string) {
    noStore();
    const firestore = getFirestore(firebaseApp);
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

export default async function VendorsPage() {
  const auth = getAuth(firebaseApp);
  const user = auth.currentUser;

  // This check is mainly for type-safety. The layout should protect the route.
  if (!user) {
    return <VendorPageSkeleton />;
  }

  const { vendors, automations } = await getVendorData(user.uid);

  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Vendors
            </h1>
            <p className="text-muted-foreground">
            Manage your vendors and their contact information.
            </p>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" disabled><Upload className="mr-2 h-4 w-4" /> Import CSV</Button>
            <AddVendorButton />
        </div>
      </header>
      <div className="mb-6">
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search vendors..." className="pl-9" />
        </div>
      </div>
      <main>
        <Suspense fallback={<VendorPageSkeleton />}>
          <VendorList vendors={vendors} automations={automations} />
        </Suspense>
      </main>
    </div>
  );
}
