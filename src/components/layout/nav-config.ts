
import { Home, Users, Workflow, FileText, Activity, BookUser, Settings, LayoutDashboard } from 'lucide-react';

export const mainNavItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/dashboard/receivables', label: 'Accounting', icon: BookUser },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Templates', icon: Workflow },
];

export const moreMenuItems = [
    { href: '/dashboard/activity', label: 'Activity', icon: Activity },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    { href: '/dashboard/home-preview', label: 'Dashboard Preview', icon: LayoutDashboard },
]

export const navItems = [...mainNavItems, ...moreMenuItems];
