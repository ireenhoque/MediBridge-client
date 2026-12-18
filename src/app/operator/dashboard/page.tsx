'use client';

import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Star,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { formatDhakaDateTime, getDhakaDateStr } from '@/lib/date';
import { cn } from '@/lib/utils';
import type {
  Appointment,
  DoctorProfile,
  OperatorAnalytics,
} from '@/types';

export default function OperatorDashboardPage() {
  const { user: authUser } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [todayStr, setTodayStr] = useState('');

  useEffect(() => {
    let active = true;
    const analyticsPromise = apiFetch<OperatorAnalytics>('/api/analytics/operator')
      .then((res) => ({ data: res.data ?? null, error: null as string | null }))
      .catch((err: unknown) => ({
        data: null as OperatorAnalytics | null,
        error: err instanceof Error ? err.message : 'Unable to load analytics.',
      }));

    Promise.all([
      apiFetch<Appointment[]>('/api/appointments/operator/queue'),
      apiFetch<DoctorProfile>('/api/doctors/me').catch(() => null),
      analyticsPromise,
    ])
      .then(([queueRes, docRes, analyticsResult]) => {
        if (!active) return;
        setTodayStr(getDhakaDateStr());
        setAppointments(queueRes.data ?? []);
        setAnalytics(analyticsResult.data);
        setAnalyticsError(analyticsResult.error);
        if (docRes?.data) {
          setDoctorProfile(docRes.data);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const todayCount = todayStr
      ? appointments.filter(
          (a) =>
            getDhakaDateStr(a.slotStart) === todayStr &&
            (a.status === 'pending' || a.status === 'confirmed'),
        ).length
      : 0;
    const pending = appointments.filter((a) => a.status === 'pending').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    return { todayCount, pending, confirmed, completed };
  }, [appointments, todayStr]);

  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'pending' || a.status === 'confirmed')
        .slice(0, 5),
    [appointments],
  );

  const maxMonthlyCount = useMemo(() => {
    if (!analytics || analytics.monthlyAppointments.length === 0) return 1;
    return Math.max(
      1,
      ...analytics.monthlyAppointments.map((m) => m.totalAppointments),
    );
  }, [analytics]);

  const maxMonthlyRevenue = useMemo(() => {
    if (!analytics || analytics.monthlyRevenue.length === 0) return 1;
    return Math.max(1, ...analytics.monthlyRevenue.map((m) => m.revenue));
  }, [analytics]);

  return (
    <DashboardShell
      requiredRole="operator"
      title="Doctor / Operator Dashboard"
      description="Manage your specialist profile, today's queue, and consultation schedules."
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Today&apos;s Active
                </CardTitle>
                <CalendarClock className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.todayCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending Review
                </CardTitle>
                <Clock className="size-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Confirmed
                </CardTitle>
                <CheckCircle2 className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.confirmed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Completed
                </CardTitle>
                <Stethoscope className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </CardContent>
            </Card>
          </div>

          {/* Revenue, Rating & Monthly Analytics */}
          {analyticsError ? (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{analyticsError}</span>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Total Collected Consultation Revenue
                    </CardTitle>
                    <CreditCard className="size-4 text-emerald-600" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {formatBDT(analytics?.totalRevenue ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      From {analytics?.paidPayments ?? 0} successfully paid consultation(s).
                      Collected consultation revenue, not bank payouts.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Paid Appointments
                    </CardTitle>
                    <CheckCircle2 className="size-4 text-teal-600" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{analytics?.paidPayments ?? 0}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Successfully paid consultations
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Average Patient Rating
                    </CardTitle>
                    <Star className="size-4 text-amber-500" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {analytics && analytics.reviewCount > 0
                        ? analytics.averageRating.toFixed(1)
                        : 'N/A'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {analytics?.reviewCount ?? 0} patient review(s)
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <BarChart3 className="size-5 text-emerald-600" />
                      Monthly Revenue History
                    </CardTitle>
                    <CardDescription>
                      Collected consultation revenue grouped by month (Asia/Dhaka)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {!analytics ? (
                      <p className="text-sm text-muted-foreground">
                        Complete your specialist profile below to enable analytics.
                      </p>
                    ) : analytics.monthlyRevenue.length === 0 ? (
                      <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                        No collected consultation revenue recorded yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {analytics.monthlyRevenue.map((item) => {
                          const pct = Math.round((item.revenue / maxMonthlyRevenue) * 100);
                          return (
                            <div key={item.month} className="space-y-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-foreground">{item.month}</span>
                                <span className="text-muted-foreground">
                                  {formatBDT(item.revenue)} · {item.paidPayments} paid
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-emerald-600 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <BarChart3 className="size-5 text-teal-600" />
                      Monthly Appointment Volume
                    </CardTitle>
                    <CardDescription>
                      Aggregated monthly bookings for your specialist profile (Asia/Dhaka)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {!analytics ? (
                      <p className="text-sm text-muted-foreground">
                        Complete your specialist profile below to enable analytics.
                      </p>
                    ) : analytics.monthlyAppointments.length === 0 ? (
                      <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                        No appointment volume recorded yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {analytics.monthlyAppointments.map((item) => {
                          const pct = Math.round(
                            (item.totalAppointments / maxMonthlyCount) * 100,
                          );
                          return (
                            <div key={item.month} className="space-y-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-foreground">{item.month}</span>
                                <span className="text-muted-foreground">
                                  {item.totalAppointments} total · {item.completedAppointments}{' '}
                                  completed · {item.cancelledAppointments} cancelled
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-teal-600 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Upcoming Queue Preview */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Upcoming Patient Queue</CardTitle>
                <CardDescription>
                  Pending and confirmed 30-minute consultations
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/operator/availability"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Manage Availability
                </Link>
                <Link
                  href="/operator/queue"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'bg-teal-600 text-white hover:bg-teal-700',
                  )}
                >
                  Open Full Queue
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No upcoming appointments in your queue.
                </p>
              ) : (
                upcomingAppointments.map((appt) => (
                  <div
                    key={appt._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">{appt.patientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDhakaDateTime(appt.slotStart)} · {appt.consultationType} ·{' '}
                        {appt.symptoms}
                      </p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {appt.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Specialist Profile Summary */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Specialist Profile & Credentials</CardTitle>
                <CardDescription>
                  View or update your clinical profile, photo, and consultation fee.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  Verification: {doctorProfile?.verificationStatus ?? 'Not created'}
                </Badge>
                <Link
                  href="/operator/profile"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Manage Profile
                </Link>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Specialist</p>
                <p className="font-medium text-foreground">
                  {doctorProfile?.fullName ?? authUser?.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Specialty</p>
                <p className="font-medium text-foreground">
                  {doctorProfile?.specialty || 'Not configured'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Consultation Fee</p>
                <p className="font-medium text-foreground">
                  {doctorProfile ? formatBDT(doctorProfile.consultationFee) : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </DashboardShell>
  );
}
