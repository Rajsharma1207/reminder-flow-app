'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AppIcon } from '../icons/AppIcon';
import { navItems } from './nav-config';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '../ThemeToggle';

export default function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-background sm:flex">
      <div className="flex flex-col h-full">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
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
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-primary/10',
                    (pathname === href || (href !== '/dashboard' && pathname.startsWith(href))) && 'bg-primary/10 text-primary'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto p-4 border-t">
            <div className="flex items-center gap-3">
                <Avatar>
                    <AvatarImage src="https://i.pravatar.cc/150?u=user" alt="User" />
                    <AvatarFallback>U</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="text-sm font-medium">User</p>
                    <p className="text-xs text-muted-foreground">user@reminderflow.com</p>
                </div>
                <ThemeToggle />
            </div>
        </div>
      </div>
    </aside>
  );
}
