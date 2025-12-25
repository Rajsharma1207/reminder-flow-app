
import { Home, Users, Workflow, Settings, Receipt } from 'lucide-react';

export const navItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/dashboard/receivables', label: 'Receivables', icon: Receipt },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Automations', icon: Workflow },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

    