'use client';

import {
  CalendarClock,
  Clock,
  Heart,
  LayoutDashboard,
  Loader2,
  ShieldCheck,
  Stethoscope,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  patient: [
    { href: '/patient/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/patient/appointments', label: 'My Appointments', icon: CalendarClock },
    { href: '/patient/saved', label: 'Saved Specialists', icon: Heart },
    { href: '/specialists', label: 'Find Specialists', icon: Stethoscope },
    { href: '/patient/profile', label: 'Profile', icon: User },
  ],
  operator: [
    { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/operator/queue', label: 'Patient Queue', icon: CalendarClock },
    { href: '/operator/availability', label: 'Availability', icon: Clock },
    { href: '/operator/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Admin Console', icon: ShieldCheck },
    { href: '/admin/profile', label: 'Profile', icon: User },
  ],
};

interface DashboardShellProps {
  requiredRole: UserRole;
  title: string;
  description?: string;
  children: ReactNode;
}

export function DashboardShell({
  requiredRole,
  title,
  description,
  children,
}: DashboardShellProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(`/${user.role}/dashboard`);
    }
  }, [isLoading, user, requiredRole, router]);

  if (isLoading || !user || user.role !== requiredRole) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>Loading dashboard...</span>
      </div>
    );
  }

  const navItems = ROLE_NAV_ITEMS[requiredRole];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      {/* Sidebar */}
      <aside className="w-full shrink-0 lg:w-60">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="mb-4 border-b pb-3">
            <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <Badge variant="secondary" className="mt-2 capitalize">
              {user.role === 'operator' ? 'Doctor / Operator' : user.role}
            </Badge>
          </div>
          <nav className="flex flex-wrap gap-1.5 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-teal-600 text-white'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <section className="min-w-0 flex-1 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {children}
      </section>
    </div>
  );
}
