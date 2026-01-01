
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
} from '@/components/ui/sidebar';
import { AppIcon } from '@/components/icons/AppIcon';
import { UserProfileButton } from '@/components/layout/UserProfileButton';
import { mainNavItems, moreMenuItems } from '@/components/layout/nav-config';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useIsMobile } from '@/hooks/use-mobile';
import { UserProfileMenu } from '@/components/layout/UserProfileMenu';
import { AiZone } from '@/components/ai/AiZone';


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

function MobileBottomNav() {
    const pathname = usePathname();
    return (
        <div className="fixed bottom-0 left-0 z-50 w-full h-16 bg-background border-t md:hidden">
            <div className="grid h-full max-w-lg grid-cols-5 mx-auto font-medium">
                 {mainNavItems.map((item) => (
                    <Link
                        key={item.label}
                        href={item.href}
                        className={cn(
                            'inline-flex flex-col items-center justify-center px-5 hover:bg-muted group',
                             (pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))) ? 'text-primary' : 'text-muted-foreground'
                        )}
                    >
                        <item.icon className="w-5 h-5 mb-1" />
                        <span className="text-xs">{item.label}</span>
                    </Link>
                ))}
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type='button'
                            className='inline-flex flex-col items-center justify-center px-5 hover:bg-muted group text-muted-foreground'
                        >
                            <MoreHorizontal className="w-5 h-5 mb-1" />
                            <span className="text-xs">More</span>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" side="top" className="mb-2">
                        {moreMenuItems.map((item) => (
                        <DropdownMenuItem key={item.label} asChild>
                            <Link href={item.href}>
                            <item.icon className="mr-2 h-4 w-4" />
                            {item.label}
                            </Link>
                        </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    )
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
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        if (!profileLoading) {
            if (profile && !profile.onboardingCompleted) {
                if (pathname !== '/onboarding') {
                    router.push('/onboarding');
                } else {
                     setAuthChecked(true); // Allow onboarding page to render
                }
            } else if (profile) {
                 setAuthChecked(true);
            } else {
                // This case can happen briefly if the user profile doc hasn't been created yet.
                // We'll let it pass and the useUserProfile hook will continue trying to fetch.
                // The skeleton will show until the profile is available.
            }
        }
      }
    }
  }, [user, authLoading, profile, profileLoading, router, pathname]);

  if (!authChecked || !profile) {
    return <DashboardSkeleton />;
  }
  
  // A special case to prevent flashing the main layout on the onboarding page
  if (pathname === '/onboarding' && !profile.onboardingCompleted) {
      return <>{children}</>;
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
                         {[...mainNavItems, ...moreMenuItems].map((item) => (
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
            <div className="md:pl-64 flex flex-col flex-1">
                <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm md:hidden">
                    <div/>
                     <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                        <AppIcon className="h-6 w-6 text-primary" />
                        <span className="font-headline text-lg">ReminderFlow</span>
                    </Link>
                    <UserProfileMenu triggerType='mobile' />
                </header>
                 <main className="flex-1 pb-24 md:pb-0">
                    <div className="p-4 sm:p-6 lg:p-8">
                        {children}
                    </div>
                </main>
                <AiZone />
                {isMobile && <MobileBottomNav />}
            </div>
        </SidebarProvider>
    </VendorProvider>
  );
}
