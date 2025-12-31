
import { Home, Users, Workflow, FileText, Activity, BookUser, Settings, MoreHorizontal } from 'lucide-react';

export const mainNavItems = [
  { href: '/dashboard/home-preview', label: 'Home', icon: Home },
  { href: '/dashboard/receivables', label: 'Accounting', icon: BookUser },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Templates', icon: Workflow },
];

export const moreMenuItems = [
    { href: '/dashboard/activity', label: 'Activity', icon: Activity },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
]

export const navItems = [...mainNavItems, ...moreMenuItems];

