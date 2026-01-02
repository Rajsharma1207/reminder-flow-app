
'use server';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReceivableDetailClient from './ReceivableDetailClient';
import { Skeleton } from '@/components/ui/skeleton';

export async function generateStaticParams() {
  // Return an empty array.
  // This tells Next.js not to pre-render any pages at build time.
  // The pages will be rendered on the client-side when visited.
  return [];
}


function DetailPageSkeleton() {
    return (
        <div className="flex w-full flex-col max-w-4xl mx-auto">
            <header className="mb-8">
                <Skeleton className="h-8 w-48" />
            </header>
            <main className="flex flex-col gap-8">
                <Skeleton className="h-48 w-full" />
                <div className="grid md:grid-cols-3 gap-8">
                    {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full" />
                    ))}
                </div>
                 <Skeleton className="h-64 w-full" />
            </main>
        </div>
    )
}


export default async function ReceivableDetailPage({ searchParams }: { searchParams: { id?: string } }) {
  const receivableId = searchParams.id;

  if (!receivableId) {
      notFound();
  }

  // The client component will handle its own data fetching,
  // including showing a skeleton while loading and a 404 if not found.
  // The server component's only job is to render the client boundary.

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/receivables">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Accounting Hub
          </Link>
        </Button>
      </header>
       <Suspense fallback={<DetailPageSkeleton />}>
          <ReceivableDetailClient receivableId={receivableId} />
       </Suspense>
    </div>
  );
}
