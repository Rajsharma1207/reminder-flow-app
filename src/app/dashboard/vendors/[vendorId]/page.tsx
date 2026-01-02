
'use server';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VendorDetailClient from './VendorDetailClient';
import { Skeleton } from '@/components/ui/skeleton';

export async function generateStaticParams() {
  // Return an empty array.
  // This tells Next.js not to pre-render any pages at build time.
  // The pages will be rendered on the client-side when visited.
  return [];
}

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

  // This server component now only renders the client component boundary.
  // The client component, VendorDetailClient, is responsible for fetching
  // its own data, showing a loading skeleton, and handling not-found states.
  // This resolves the 404 error caused by unreliable server-side auth checks.

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/vendors">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to All Vendors
          </Link>
        </Button>
      </header>
      <main className="flex flex-col gap-8">
        <Suspense fallback={<VendorDetailSkeleton />}>
            <VendorDetailClient vendorId={vendorId} />
        </Suspense>
      </main>
    </div>
  );
}
