'use client';

import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  Save,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileImageUploader } from '@/components/shared/ProfileImageUploader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch, downloadAppointmentInvoice } from '@/lib/api';
import { formatDhakaDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { Appointment, AuthUser, PaymentRecord } from '@/types';

export default function PatientDashboardPage() {
  const { refetch: refetchSession } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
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
          setName(meRes.data.name ?? '');
          setPhone(meRes.data.phone ?? '');
          setBio(meRes.data.bio ?? '');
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

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await apiFetch<AuthUser>('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone, bio }),
      });
      if (res.data) {
        setProfile(res.data);
      }
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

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

          {/* Profile & Payment History Placeholder */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Patient Profile</CardTitle>
                <CardDescription>
                  Update your contact details and brief medical notes ({profile?.email})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProfileImageUploader
                  currentImageUrl={profile?.image}
                  displayName={name || profile?.name || 'Patient'}
                  onUploaded={async (imageUrl) => {
                    setProfile((prev) => (prev ? { ...prev, image: imageUrl } : prev));
                    await refetchSession();
                  }}
                />
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="p-name">Full Name</Label>
                    <Input
                      id="p-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="p-phone">Phone Number</Label>
                    <Input
                      id="p-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="p-bio">Medical Notes / Allergies</Label>
                    <textarea
                      id="p-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Optional allergies or chronic conditions..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isSavingProfile}
                    className="bg-teal-600 text-white hover:bg-teal-700"
                  >
                    {isSavingProfile ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 size-4" />
                    )}
                    Save Profile
                  </Button>
                </form>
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
                            {payment.amount} {payment.currency.toUpperCase()} ·{' '}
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
