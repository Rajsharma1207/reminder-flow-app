
import { Home, Users, Workflow, FileText, Activity, BookUser } from 'lucide-react';

export const navItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/dashboard/ledger', label: 'Ledger', icon: BookUser },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Automations', icon: Workflow },
  { href: '/dashboard/activity', label: 'Activity', icon: Activity },
];
