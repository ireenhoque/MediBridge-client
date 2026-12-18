'use client';

import {
  CalendarClock,
  ChevronDown,
  Clock,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/specialists', label: 'Find Specialists' },
  { href: '/departments', label: 'Departments' },
  { href: '/ai-assistant', label: 'AI Health Assistant' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

const ROLE_LABELS: Record<string, string> = {
  patient: 'Patient',
  operator: 'Doctor',
  admin: 'Admin',
};

export function Navbar() {
  const { user, isLoading, isLoggingOut, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'MB';

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-lg bg-teal-600 text-white shadow-sm">
            <HeartPulse className="size-5" />
          </span>
          <span className="text-lg text-foreground">
            Medi<span className="text-teal-600">Bridge</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {isLoading ? (
            <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border bg-card px-2.5 py-1.5 text-sm transition-colors hover:bg-muted focus:outline-none">
                <Avatar className="size-7">
                  <AvatarImage src={user.image ?? undefined} alt={user.name} />
                  <AvatarFallback className="bg-teal-600/15 text-xs font-semibold text-teal-700">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-32 truncate font-medium">{user.name}</span>
                <Badge variant="secondary" className="text-[11px]">
                  {ROLE_LABELS[user.role] ?? user.role}
                </Badge>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Link
                    href={`/${user.role}/dashboard`}
                    className="flex w-full items-center gap-2"
                  >
                    <LayoutDashboard className="size-4" />
                    <span>Dashboard</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link
                    href={`/${user.role}/profile`}
                    className="flex w-full items-center gap-2"
                  >
                    <User className="size-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                {user.role === 'patient' && (
                  <DropdownMenuItem>
                    <Link
                      href="/patient/appointments"
                      className="flex w-full items-center gap-2"
                    >
                      <CalendarClock className="size-4" />
                      <span>My Appointments</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                {user.role === 'operator' && (
                  <>
                    <DropdownMenuItem>
                      <Link
                        href="/operator/queue"
                        className="flex w-full items-center gap-2"
                      >
                        <CalendarClock className="size-4" />
                        <span>Patient Queue</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Link
                        href="/operator/availability"
                        className="flex w-full items-center gap-2"
                      >
                        <Clock className="size-4" />
                        <span>Manage Availability</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void logout()}
                  disabled={isLoggingOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: 'ghost', size: 'default' }))}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: 'default', size: 'default' }),
                  'bg-teal-600 text-white hover:bg-teal-700',
                )}
              >
                Register
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-lg border"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t pt-3">
              {user ? (
                <>
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-sm font-medium">{user.name}</span>
                    <Badge variant="secondary">{ROLE_LABELS[user.role] ?? user.role}</Badge>
                  </div>
                  <Link
                    href={`/${user.role}/dashboard`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-start')}
                  >
                    <LayoutDashboard className="mr-2 size-4" />
                    Dashboard
                  </Link>
                  <Link
                    href={`/${user.role}/profile`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-start')}
                  >
                    <User className="mr-2 size-4" />
                    Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    disabled={isLoggingOut}
                    className={cn(
                      buttonVariants({ variant: 'destructive', size: 'default' }),
                      'w-full justify-center',
                    )}
                  >
                    <LogOut className="mr-2 size-4" />
                    {isLoggingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      buttonVariants({ variant: 'default' }),
                      'w-full bg-teal-600 text-white hover:bg-teal-700',
                    )}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
