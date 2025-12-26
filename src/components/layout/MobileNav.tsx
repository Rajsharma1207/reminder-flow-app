'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navItems } from './nav-config';
import { cn } from '@/lib/utils';
import { AppIcon } from '../icons/AppIcon';
import { UserProfileMenu } from './UserProfileMenu';

function MobileHeader() {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm sm:hidden">
      <UserProfileMenu triggerType="mobile" />
      <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
        <AppIcon className="h-6 w-6 text-primary" />
        <span className="font-headline text-lg">ReminderFlow</span>
      </Link>
      <div className="w-10"></div>
      {/* Spacer to balance the header */}
    </header>
  );
}

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <>
      <MobileHeader />
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 backdrop-blur-sm sm:hidden">
        <div className="grid h-16 grid-cols-5 items-center">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors',
                pathname === href ||
                  (href !== '/dashboard' && pathname.startsWith(href))
                  ? 'text-primary'
                  : 'hover:text-primary'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
