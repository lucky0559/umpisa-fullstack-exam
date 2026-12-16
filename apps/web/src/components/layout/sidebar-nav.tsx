'use client';

import type { Role } from '@pirma/shared';
import {
  BarChart3,
  Bell,
  CheckSquare,
  FilePlus,
  FileText,
  LayoutDashboard,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/features/auth/auth-store';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/requests', label: 'My Requests', icon: FileText },
  { href: '/requests/new', label: 'New Request', icon: FilePlus },
  { href: '/approvals', label: 'Approvals', icon: CheckSquare, roles: ['APPROVER', 'ADMIN'] },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['ADMIN'] },
];

/** The longest matching href wins, so /requests/new does not also light up My Requests. */
function activeHref(pathname: string, items: NavItem[]): string | undefined {
  return items
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const role = useAuthStore((s) => s.user?.role);
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((i) => !i.roles || (role && i.roles.includes(role)));
  const active = activeHref(pathname, items);

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={href === active ? 'page' : undefined}
          className={cn(
            'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
            href === active && 'bg-muted text-foreground',
            href !== active && 'text-muted-foreground',
          )}
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
