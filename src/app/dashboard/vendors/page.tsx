
'use server';
import { PlusCircle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Suspense } from 'react';
import VendorList, { VendorPageSkeleton } from './VendorList';
import { AddVendorButton } from './AddVendorButton';
import { getVendorData } from './data-access';


export default async function VendorsPage() {
  const { vendors, automations } = await getVendorData();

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
