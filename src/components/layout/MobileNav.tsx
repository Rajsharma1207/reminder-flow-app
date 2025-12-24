'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navItems } from './nav-config';
import { cn } from '@/lib/utils';

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 backdrop-blur-sm sm:hidden">
      <div className="grid h-16 grid-cols-5 items-center">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors',
              (pathname === href || (href !== '/dashboard' && pathname.startsWith(href))) ? 'text-primary' : 'hover:text-primary'
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
