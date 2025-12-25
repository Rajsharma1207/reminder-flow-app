'use client';
import React from 'react';
import SideNav from '@/components/layout/SideNav';
import MobileNav from '@/components/layout/MobileNav';
import { VendorProvider } from '@/contexts/VendorContext';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <VendorProvider>
      <div className="flex min-h-screen w-full bg-muted/40 font-body">
        <SideNav />
        <MobileNav />
        <main className="flex-1 sm:pl-64">
          <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </VendorProvider>
  );
}
