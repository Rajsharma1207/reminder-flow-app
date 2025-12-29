
'use server';
import { PlusCircle, Upload, List, LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Suspense } from 'react';
import { AddVendorButton } from './AddVendorButton';
import VendorsPageClient, { VendorPageSkeleton } from './VendorsPageClient';


export default async function VendorsPage() {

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
      
      <main>
        <Suspense fallback={<VendorPageSkeleton />}>
          <VendorsPageClient />
        </Suspense>
      </main>
    </div>
  );
}
