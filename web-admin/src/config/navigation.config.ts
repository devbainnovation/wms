import {
  LayoutDashboard,
  Users,
  Cpu,
  FileClock,
  UserCircle,
  LucideIcon,
} from 'lucide-react';

/**
 * Menu Item Configuration interface
 */
export interface NavigationMenuItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  requiredRole?: 'SUPER_ADMIN' | 'ADMIN';
  badge?: string;
}

/**
 * Global Admin Sidebar Navigation Configuration.
 * Separate menus can easily be added, hidden, or restricted by role.
 */
export const ADMIN_NAVIGATION_ITEMS: NavigationMenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    description: 'System metrics and quick status overview',
  },
  {
    id: 'customers',
    label: 'Customers',
    href: '/customers',
    icon: Users,
    description: 'Manage customers and device allocations',
  },
  {
    id: 'devices',
    label: 'Devices',
    href: '/devices',
    icon: Cpu,
    description: 'Hardware inventory and component mapping',
  },
  {
    id: 'trigger-logs',
    label: 'Trigger Logs',
    href: '/trigger-logs',
    icon: FileClock,
    description: 'Autonomous and manual valve/motor audit history',
    requiredRole: 'SUPER_ADMIN',
  },
  {
    id: 'profile',
    label: 'My Profile',
    href: '/profile',
    icon: UserCircle,
    description: 'Admin account security and credentials',
  },
];
