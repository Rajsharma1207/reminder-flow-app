'use server';
import { PlusCircle, Upload, Users, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import VendorList from './VendorList';
import { AddVendorButton } from './AddVendorButton';

function VendorPageSkeleton() {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
                 <Card key={i} className="shadow-sm">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="flex-1 space-y-2">
                                <div className="h-5 w-3/4 rounded-md bg-muted/50 animate-pulse" />
                                <div className="h-4 w-1/2 rounded-md bg-muted/50 animate-pulse" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}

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
      <div className="mb-6">
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search vendors..." className="pl-9" />
        </div>
      </div>
      <main>
        <Suspense fallback={<VendorPageSkeleton />}>
          <VendorList />
        </Suspense>
      </main>
    </div>
  );
}
