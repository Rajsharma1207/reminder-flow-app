
import { Home, Users, Workflow, Settings, Receipt, FileText } from 'lucide-react';

export const navItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/dashboard/receivables', label: 'Receivables', icon: FileText },
  { href: '/dashboard/vendors', label: 'Vendors', icon: Users },
  { href: '/dashboard/flows', label: 'Automations', icon: Workflow },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];
