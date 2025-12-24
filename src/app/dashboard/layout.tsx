'use client';
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import SideNav from '@/components/layout/SideNav';
import MobileNav from '@/components/layout/MobileNav';
import { useIsMobile } from '@/hooks/use-mobile';
import { Skeleton } from '@/components/ui/skeleton';

// Mock auth check
const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // In a real app, you'd check a token or call an API
    // For this demo, we'll just simulate a logged-in user after a short delay
    const timer = setTimeout(() => {
      setIsAuthenticated(true);
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return { isAuthenticated, isLoading };
};

const LoadingSkeleton = () => (
    <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
);


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full bg-muted/40 font-body">
      {isMobile === undefined ? (
        // Render a skeleton or placeholder during SSR and initial hydration
        <Skeleton className="w-64" />
      ) : isMobile ? (
        <MobileNav />
      ) : (
        <SideNav />
      )}
       <main className={`flex-1 ${isMobile ? 'mb-16' : 'ml-64'}`}>
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
