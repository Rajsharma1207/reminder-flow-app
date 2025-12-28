'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AppIcon } from '../icons/AppIcon';
import { navItems } from './nav-config';
import { cn } from '@/lib/utils';
import { UserProfileButton } from './UserProfileButton';

export default function SideNav() {
  const pathname = usePathname();

  return (
    <aside className={cn("fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground sm:flex transition-colors duration-300")}>
      <div className="flex flex-col h-full">
        <div className="flex h-16 items-center border-b px-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-semibold"
          >
            <AppIcon className="h-6 w-6 text-primary" />
            <span className="font-headline text-lg">ReminderFlow</span>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="grid items-start px-4 text-sm font-medium">
            {navItems.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground/80 transition-all hover:text-sidebar-foreground hover:bg-sidebar-accent',
                    (pathname === href ||
                      (href !== '/dashboard' && pathname.startsWith(href))) &&
                      'bg-sidebar-accent text-sidebar-accent-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto p-2 border-t">
          <UserProfileButton />
        </div>
      </div>
    </aside>
  );
}
