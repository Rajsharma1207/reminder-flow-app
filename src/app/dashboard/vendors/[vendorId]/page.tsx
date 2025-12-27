
'use server';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getVendorDetailPageData } from './data-access';
import VendorDetailClient from './VendorDetailClient';
import { Skeleton } from '@/components/ui/skeleton';

function VendorDetailSkeleton() {
    return (
        <div className="flex flex-col gap-8">
            <Skeleton className="h-40 w-full" />
            <div className="grid md:grid-cols-3 gap-8">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-96 w-full" />
        </div>
    )
}

export default async function VendorDetailPage({ params }: { params: { vendorId: string } }) {
  const { vendorId } = params;
  const data = await getVendorDetailPageData(vendorId);
  
  if (!data) {
    notFound();
  }
  
  const { vendor, allReceivables, allPayments } = data;

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/ledger">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Vendor Ledger
          </Link>
        </Button>
      </header>
      <main className="flex flex-col gap-8">
        <Suspense fallback={<VendorDetailSkeleton />}>
            <VendorDetailClient 
                vendor={vendor} 
                allReceivables={allReceivables} 
                allPayments={allPayments} 
            />
        </Suspense>
      </main>
    </div>
  );
}
