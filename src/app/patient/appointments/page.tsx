'use client';

import {
  AlertCircle,
  CalendarClock,
  CreditCard,
  FileText,
  Loader2,
  Stethoscope,
  Video,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Appointment, AppointmentStatus, CheckoutSessionResponse } from '@/types';

const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  confirmed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  completed: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  cancelled: 'bg-muted text-muted-foreground',
  rejected: 'bg-destructive/15 text-destructive',
};

export default function PatientAppointmentsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    if (authLoading || !user || user.role !== 'patient') {
      return;
    }
    let active = true;
    apiFetch<Appointment[]>('/api/appointments/my')
      .then((res) => {
        if (!active) return;
        setAppointments(res.data ?? []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load appointments.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user, refreshTick]);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await apiFetch<Appointment>(`/api/appointments/${id}/cancel`, {
        method: 'PATCH',
      });
      toast.success('Appointment cancelled.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  const handlePayNow = async (appointmentId: string) => {
    setPayingId(appointmentId);
    try {
      const res = await apiFetch<CheckoutSessionResponse>('/api/payments/checkout-session', {
        method: 'POST',
        body: JSON.stringify({ appointmentId }),
      });
      if (res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }
      toast.error('Checkout URL was not returned.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to start payment.');
    } finally {
      setPayingId(null);
    }
  };

  return (
    <DashboardShell
      requiredRole="patient"
      title="My Appointments"
      description="Track your booked 30-minute consultations, notes, and prescriptions."
    >
      <div className="flex justify-end">
        <Link
          href="/specialists"
          className={cn(
            buttonVariants({ variant: 'default' }),
            'bg-teal-600 text-white hover:bg-teal-700',
          )}
        >
          Book New Consultation
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mb-2 size-7 text-destructive" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button type="button" variant="outline" className="mt-4" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-12 text-center">
          <p className="font-medium text-foreground">No appointments booked yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse verified specialists to select an available 30-minute slot.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const canCancel = appt.status === 'pending' || appt.status === 'confirmed';
            const canPay = canCancel && appt.paymentStatus !== 'paid';
            const start = new Date(appt.slotStart);
            const end = new Date(appt.slotEnd);

            return (
              <Card key={appt._id}>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
                  <div>
                    <CardTitle className="text-lg">{appt.doctorName}</CardTitle>
                    <p className="text-xs capitalize text-muted-foreground">
                      Department: {appt.departmentSlug.replace('-', ' ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={STATUS_BADGE_CLASS[appt.status]}>{appt.status}</Badge>
                    <Badge variant="outline">Payment: {appt.paymentStatus}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <div className="flex flex-wrap gap-5">
                    <span className="flex items-center gap-1.5">
                      <CalendarClock className="size-4 text-teal-600" />
                      {start.toLocaleDateString()} ·{' '}
                      {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                      {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="flex items-center gap-1.5 capitalize">
                      <Video className="size-4 text-teal-600" />
                      {appt.consultationType}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Stethoscope className="size-4 text-teal-600" />
                      Fee: ${appt.consultationFee}
                    </span>
                  </div>
                  <p className="rounded-md bg-muted/40 p-2.5 text-xs">
                    <strong className="text-foreground">Reason:</strong> {appt.symptoms}
                  </p>

                  {(appt.consultationNotes || appt.prescription) && (
                    <div className="space-y-2 rounded-lg border border-teal-600/20 bg-teal-600/5 p-3 text-xs">
                      <p className="flex items-center gap-1.5 font-semibold text-foreground">
                        <FileText className="size-3.5 text-teal-600" />
                        Consultation Record
                      </p>
                      {appt.consultationNotes && (
                        <p>
                          <strong className="text-foreground">Notes:</strong>{' '}
                          {appt.consultationNotes}
                        </p>
                      )}
                      {appt.prescription && (
                        <div className="space-y-1 border-t border-teal-600/15 pt-2">
                          <p>
                            <strong className="text-foreground">Medications:</strong>{' '}
                            {appt.prescription.medications}
                          </p>
                          <p>
                            <strong className="text-foreground">Instructions:</strong>{' '}
                            {appt.prescription.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {(canPay || canCancel) && (
                    <div className="flex flex-wrap justify-end gap-2 pt-1">
                      {canPay && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={payingId === appt._id}
                          onClick={() => void handlePayNow(appt._id)}
                          className="bg-teal-600 text-white hover:bg-teal-700"
                        >
                          {payingId === appt._id ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="mr-1.5 size-3.5" />
                          )}
                          Pay Now (${appt.consultationFee})
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={cancellingId === appt._id}
                          onClick={() => void handleCancel(appt._id)}
                        >
                          {cancellingId === appt._id ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <XCircle className="mr-1.5 size-3.5" />
                          )}
                          Cancel Appointment
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
