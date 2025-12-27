'use client';
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SideNav from '@/components/layout/SideNav';
import MobileNav from '@/components/layout/MobileNav';
import { VendorProvider } from '@/contexts/VendorContext';
import { useUser } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';

function DashboardSkeleton() {
    return (
      <div className="flex min-h-screen w-full bg-muted/40">
        <div className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-background sm:flex">
          <div className="flex h-16 items-center border-b px-6">
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex-1 overflow-y-auto py-4">
            <div className="grid items-start px-4 text-sm font-medium">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full my-1" />)}
            </div>
          </div>
          <div className="mt-auto p-4 border-t">
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2 mt-1" />
                </div>
            </div>
          </div>
        </div>
        <div className="flex-1 sm:pl-64">
          <div className="p-4 sm:p-6 lg:p-8">
            <Skeleton className="h-screen w-full" />
          </div>
        </div>
      </div>
    );
}


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
    }
  }, [user, loading, router]);

  // Render the layout shell immediately.
  // The actual pages will suspend and show skeletons while waiting for data.
  // This prevents the entire UI from being blocked by the auth check.
  return (
    <VendorProvider>
      <div className="flex min-h-screen w-full bg-muted/40 font-body">
        <SideNav />
        <div className="flex flex-col flex-1 sm:pl-64">
            <MobileNav />
            <main className="flex-1 pb-16 sm:pb-0">
                <div className="p-4 sm:p-6 lg:p-8">
                  {loading ? <DashboardSkeleton /> : children}
                </div>
            </main>
        </div>
      </div>
    </VendorProvider>
  );
}
