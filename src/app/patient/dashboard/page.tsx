'use client';

import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch, downloadAppointmentInvoice } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { formatDhakaDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { Appointment, AuthUser, PaymentRecord } from '@/types';

export default function PatientDashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Appointment[]>('/api/appointments/my'),
      apiFetch<AuthUser>('/api/users/me'),
      apiFetch<PaymentRecord[]>('/api/payments/my'),
    ])
      .then(([apptRes, meRes, payRes]) => {
        if (!active) return;
        setAppointments(apptRes.data ?? []);
        setPayments(payRes.data ?? []);
        if (meRes.data) {
          setProfile(meRes.data);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = appointments.length;
    const upcoming = appointments.filter(
      (a) => a.status === 'pending' || a.status === 'confirmed',
    ).length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
    return { total, upcoming, completed, cancelled };
  }, [appointments]);

  const upcomingList = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'pending' || a.status === 'confirmed')
        .slice(0, 3),
    [appointments],
  );

  const pastList = useMemo(
    () =>
      appointments
        .filter(
          (a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'rejected',
        )
        .slice(0, 3),
    [appointments],
  );

  const appointmentStatusById = useMemo(() => {
    const map = new Map<string, Appointment['status']>();
    for (const a of appointments) {
      map.set(a._id, a.status);
    }
    return map;
  }, [appointments]);

  const handleDownloadInvoice = async (appointmentId: string) => {
    setDownloadingInvoiceId(appointmentId);
    try {
      await downloadAppointmentInvoice(appointmentId);
      toast.success('Invoice PDF downloaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to download invoice.');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  return (
    <DashboardShell
      requiredRole="patient"
      title="Patient Dashboard"
      description="Overview of your appointments, consultation records, and profile details."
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
                  Total Bookings
                </CardTitle>
                <CalendarClock className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Upcoming
                </CardTitle>
                <CalendarCheck className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.upcoming}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Completed
                </CardTitle>
                <CheckCircle2 className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Cancelled
                </CardTitle>
                <XCircle className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.cancelled}</p>
              </CardContent>
            </Card>
          </div>

          {/* Upcoming & Past Appointments */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Upcoming Appointments</CardTitle>
                  <CardDescription>Pending and confirmed consultations</CardDescription>
                </div>
                <Link
                  href="/patient/appointments"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  View All
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingList.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No upcoming appointments.{' '}
                    <Link href="/specialists" className="text-teal-600 hover:underline">
                      Find a specialist
                    </Link>
                    .
                  </p>
                ) : (
                  upcomingList.map((appt) => (
                    <div
                      key={appt._id}
                      className="flex items-center justify-between rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">{appt.doctorName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDhakaDateTime(appt.slotStart)} · {appt.consultationType}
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

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Past Appointments</CardTitle>
                <CardDescription>Completed, cancelled, or rejected visits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pastList.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No past appointments yet.</p>
                ) : (
                  pastList.map((appt) => (
                    <div
                      key={appt._id}
                      className="space-y-1 rounded-lg border p-3 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground">{appt.doctorName}</p>
                        <Badge variant="outline" className="capitalize">
                          {appt.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDhakaDateTime(appt.slotStart)}
                      </p>
                      {appt.consultationNotes && (
                        <p className="text-xs text-teal-700 dark:text-teal-300">
                          Notes available in My Appointments
                        </p>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Profile Summary & Payment History */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Patient Profile</CardTitle>
                  <CardDescription>{profile?.email}</CardDescription>
                </div>
                <Link
                  href="/patient/profile"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Edit Profile
                </Link>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{profile?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Phone: {profile?.phone || 'Not provided'}
                    </p>
                  </div>
                </div>
                {profile?.bio && (
                  <p className="rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground">
                    {profile.bio}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Manage your profile photo, contact number, and medical notes on your dedicated
                  Profile page.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CreditCard className="size-5 text-teal-600" />
                    Payment History
                  </CardTitle>
                  <CardDescription>Stripe checkout transactions</CardDescription>
                </div>
                <Link
                  href="/patient/appointments"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Pay Eligible
                </Link>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                {payments.length === 0 ? (
                  <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center">
                    <p className="font-medium text-foreground">No payment records yet.</p>
                    <p className="mt-1 text-xs">
                      Payments initiated from My Appointments will appear here.
                    </p>
                  </div>
                ) : (
                  payments.slice(0, 5).map((payment) => {
                    const apptStatus = appointmentStatusById.get(payment.appointmentId);
                    const canDownload =
                      payment.status === 'paid' &&
                      apptStatus !== 'cancelled' &&
                      apptStatus !== 'rejected';
                    return (
                      <div
                        key={payment._id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                      >
                        <div>
                          <p className="font-medium text-foreground">{payment.doctorName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatBDT(payment.amount)} ·{' '}
                            {new Date(payment.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={payment.status === 'paid' ? 'default' : 'secondary'}
                            className="capitalize"
                          >
                            {payment.status}
                          </Badge>
                          {canDownload && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={downloadingInvoiceId === payment.appointmentId}
                              onClick={() => void handleDownloadInvoice(payment.appointmentId)}
                            >
                              {downloadingInvoiceId === payment.appointmentId ? (
                                <Loader2 className="mr-1 size-3 animate-spin" />
                              ) : (
                                <Download className="mr-1 size-3" />
                              )}
                              Invoice
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
