'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronRight, FileText } from 'lucide-react';
import { GreetingHeader } from './GreetingHeader';
import { SummaryCards } from './SummaryCards';
import { ActionZone } from './ActionZone';
import { TrendsChart } from './TrendsChart';
import { AiZone } from '@/components/ai/AiZone';
import { Skeleton } from '@/components/ui/skeleton';

// This is a special, isolated preview page.
// It uses mocked data and new components to showcase a redesigned home screen
// without touching any of the existing, live dashboard code.
// To revert, simply delete the 'home-preview' directory.

function RecentActivityPreview() {
    // In a real scenario, this would use `useCollection`.
    // For this safe preview, we show an empty but helpful state.
    const hasActivity = false; // Mocked for preview
  
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {hasActivity ? (
            <div>{/* Real activity list would go here */}</div>
          ) : (
            <div className="text-center py-10 text-muted-foreground">
              <FileText className="mx-auto h-10 w-10 mb-2" />
              <h4 className="font-semibold text-foreground">No recent activity</h4>
              <p className="text-sm">Your latest transactions and sent reminders will appear here.</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
}

function PreviewSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-1">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-5 w-64" />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
        </div>
    )
}

export default function HomePreviewPage() {
  return (
    // Using a max-width to simulate a mobile-first view
    <div className="mx-auto max-w-lg space-y-6 pb-24">
        <Suspense fallback={<PreviewSkeleton />}>
            <GreetingHeader />
            <SummaryCards />
            <ActionZone />
            <TrendsChart />
            <RecentActivityPreview />
            <AiZone />

            <div className="pt-8 text-center">
                 <Button asChild variant="ghost">
                    <Link href="/dashboard">Return to Original Dashboard <ChevronRight className="h-4 w-4" /></Link>
                </Button>
            </div>
        </Suspense>
    </div>
  );
}
