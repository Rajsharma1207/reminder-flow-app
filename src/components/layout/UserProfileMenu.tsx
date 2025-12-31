
'use client';
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  Settings,
  HelpCircle,
  Info,
  User as UserIcon,
  Moon,
  Sun,
  Activity,
  MoreHorizontal
} from 'lucide-react';
import { useUser } from '@/firebase';
import { signOutUser } from '@/firebase/auth/auth';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from 'next-themes';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

import { SidebarTrigger } from '../ui/sidebar';
import { moreMenuItems } from './nav-config';

const getInitials = (name?: string | null, email?: string | null) => {
  if (name) {
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
  if (email) {
    return email.charAt(0).toUpperCase();
  }
  return 'U';
};

const getProviderName = (providerId?: string) => {
  switch (providerId) {
    case 'google.com':
      return 'Google';
    case 'password':
      return 'Email';
    case 'phone':
      return 'Phone';
    default:
      return 'Unknown';
  }
};

const menuItems = [
  {
    group: 'Account',
    items: [
      {
        href: '/dashboard/settings',
        label: 'Account Settings',
        icon: UserIcon,
      },
      { href: '/dashboard/settings', label: 'App Settings', icon: Settings },
    ],
  },
  {
    group: 'About',
    items: [
      { href: '#', label: 'About ReminderFlow', icon: Info },
      { href: '#', label: 'Help & Support', icon: HelpCircle },
    ],
  },
];

function MobileProfileMenuContent() {
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out.',
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        title: 'Logout Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  const provider = user?.providerData[0]?.providerId;

  return (
    <div className="flex flex-col h-full">
      <SheetHeader className="p-4 sm:p-6 border-b">
        <SheetTitle className="sr-only">User Profile Menu</SheetTitle>
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage
              src={user?.photoURL || undefined}
              alt={user?.displayName || 'User'}
            />
            <AvatarFallback className="text-lg">
              {getInitials(user?.displayName, user?.email)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 truncate">
            <p className="text-base font-semibold truncate text-left">
              {user?.displayName || 'Guest User'}
            </p>
            <p className="text-sm text-muted-foreground truncate text-left">
              {user?.email || 'Sign in to get started'}
            </p>
            {user && (
              <p className="text-xs text-muted-foreground mt-1 text-left">
                Signed in with {getProviderName(provider)}
              </p>
            )}
          </div>
        </div>
      </SheetHeader>
      <div className="flex-grow overflow-y-auto px-2 sm:px-4 py-2">
        {menuItems.map((group) => (
          <div key={group.group} className="mb-4">
            <h3 className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-left">
              {group.group}
            </h3>
            <div className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 rounded-md px-2 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}

        <div className="mb-4">
          <h3 className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-left">
            Theme
          </h3>
          <div className="space-y-1">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-full flex items-center gap-3 rounded-md px-2 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-muted-foreground" />
              ) : (
                <Moon className="h-5 w-5 text-muted-foreground" />
              )}
              <span>Toggle Theme</span>
            </button>
          </div>
        </div>
      </div>
      <div className="mt-auto p-4 border-t">
        {user ? (
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 rounded-md px-2 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-5 w-5" />
            <span>Log Out</span>
          </button>
        ) : (
          <Button onClick={() => router.push('/login')} className="w-full">
            Sign In
          </Button>
        )}
      </div>
    </div>
  );
}

function DesktopProfileMenuContent() {
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out.',
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        title: 'Logout Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };
  
  const provider = user?.providerData[0]?.providerId;

  return (
     <>
      <div className="p-2">
        <div className="flex items-center gap-3 p-2">
            <Avatar className="h-9 w-9">
                <AvatarImage src={user?.photoURL || undefined} alt={user?.displayName || 'User'} />
                <AvatarFallback>{getInitials(user?.displayName, user?.email)}</AvatarFallback>
            </Avatar>
            <div className="grid gap-0.5">
                <p className="font-semibold text-sm">{user?.displayName || 'Guest User'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
        </div>
      </div>
      <DropdownMenuSeparator />
       {menuItems[0].items.map((item) => (
        <DropdownMenuItem key={item.label} asChild>
            <Link href={item.href}><item.icon className="mr-2 h-4 w-4" />{item.label}</Link>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
        <span>Toggle Theme</span>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
       <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log Out</span>
       </DropdownMenuItem>
    </>
  );
}


export function UserProfileButton({
  triggerType,
}: {
  triggerType: 'desktop' | 'mobile';
}) {
  const { user } = useUser();

  const TriggerAvatar = (
    <Avatar className={triggerType === 'desktop' ? 'h-9 w-9' : 'h-10 w-10'}>
      <AvatarImage
        src={user?.photoURL || undefined}
        alt={user?.displayName || 'User'}
      />
      <AvatarFallback>
        {getInitials(user?.displayName, user?.email)}
      </AvatarFallback>
    </Avatar>
  );

  if (triggerType === 'mobile') {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            {TriggerAvatar}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0">
           <SheetHeader className="sr-only">
            <SheetTitle>User Profile Menu</SheetTitle>
          </SheetHeader>
          <MobileProfileMenuContent />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div className="flex items-center gap-2">
       {TriggerAvatar}
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64" align="end" forceMount>
                <DesktopProfileMenuContent />
            </DropdownMenuContent>
        </DropdownMenu>
    </div>
  );
}
