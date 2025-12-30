'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { VendorProvider } from '@/contexts/VendorContext';
import { useUser, useUserProfile } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { 
    SidebarProvider,
    Sidebar,
    SidebarHeader,
    SidebarContent,
    SidebarFooter,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarTrigger,
    SidebarInset
} from '@/components/ui/sidebar';
import { AppIcon } from '@/components/icons/AppIcon';
import { UserProfileButton } from '@/components/layout/UserProfileButton';
import { navItems } from '@/components/layout/nav-config';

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
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm sm:hidden" />
          <main className="p-4 sm:p-6 lg:p-8">
            <div className="mb-8">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-1/3 mt-2" />
            </div>
             <Skeleton className="h-[600px] w-full" />
          </main>
        </div>
      </div>
    );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading: authLoading } = useUser();
  const { profile, loading: profileLoading } = useUserProfile();
  const router = useRouter();
  const pathname = usePathname();
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        if (!profileLoading && profile && !profile.onboardingCompleted) {
          router.push('/onboarding');
        } else {
          setAuthChecked(true);
        }
      }
    }
  }, [user, authLoading, profile, profileLoading, router]);

  if (!authChecked || !profile) {
    return <DashboardSkeleton />;
  }
  
  return (
    <VendorProvider>
        <SidebarProvider>
            <Sidebar>
                <SidebarHeader>
                     <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                        <AppIcon className="h-6 w-6 text-primary" />
                        <span className="font-headline text-lg">ReminderFlow</span>
                    </Link>
                </SidebarHeader>
                <SidebarContent>
                    <SidebarMenu>
                         {navItems.map((item) => (
                            <SidebarMenuItem key={item.href}>
                                <SidebarMenuButton
                                    asChild
                                    isActive={pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))}
                                    tooltip={item.label}
                                >
                                     <Link href={item.href}>
                                        <item.icon />
                                        <span>{item.label}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                         ))}
                    </SidebarMenu>
                </SidebarContent>
                <SidebarFooter>
                    <UserProfileButton />
                </SidebarFooter>
            </Sidebar>
            <SidebarInset>
                <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm md:hidden">
                    <UserProfileButton />
                     <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                        <AppIcon className="h-6 w-6 text-primary" />
                        <span className="font-headline text-lg">ReminderFlow</span>
                    </Link>
                    <SidebarTrigger />
                </header>
                 <main className="flex-1 pb-16 md:pb-0">
                    <div className="p-4 sm:p-6 lg:p-8">
                        {children}
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    </VendorProvider>
  );
}
