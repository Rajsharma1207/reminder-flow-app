
import { Home, Users, Workflow, FileText, Activity } from 'lucide-react';

export const navItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/dashboard/receivables', label: 'Receivables', icon: FileText },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Automations', icon: Workflow },
  { href: '/dashboard/activity', label: 'Activity', icon: Activity },
];
