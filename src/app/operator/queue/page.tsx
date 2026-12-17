'use client';

import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileText,
  Loader2,
  Save,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Appointment, AppointmentStatus } from '@/types';

const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  confirmed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  completed: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  cancelled: 'bg-muted text-muted-foreground',
  rejected: 'bg-destructive/15 text-destructive',
};

export default function OperatorQueuePage() {
  const { user, isLoading: authLoading } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Consultation notes & prescription modal
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [notes, setNotes] = useState('');
  const [medications, setMedications] = useState('');
  const [instructions, setInstructions] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    if (authLoading || !user || user.role !== 'operator') {
      return;
    }
    let active = true;
    apiFetch<Appointment[]>('/api/appointments/operator/queue')
      .then((res) => {
        if (!active) return;
        setAppointments(res.data ?? []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load appointment queue.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user, refreshTick]);

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    setUpdatingId(id);
    try {
      await apiFetch<Appointment>(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Appointment marked as ${status}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const openConsultationModal = (appt: Appointment) => {
    setEditingAppt(appt);
    setNotes(appt.consultationNotes ?? '');
    setMedications(appt.prescription?.medications ?? '');
    setInstructions(appt.prescription?.instructions ?? '');
  };

  const handleSaveConsultation = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingAppt) return;
    setSavingRecord(true);
    try {
      const payload: {
        consultationNotes: string;
        prescription?: { medications: string; instructions: string };
      } = {
        consultationNotes: notes.trim(),
      };
      if (medications.trim() || instructions.trim()) {
        payload.prescription = {
          medications: medications.trim(),
          instructions: instructions.trim(),
        };
      }

      await apiFetch<Appointment>(`/api/appointments/${editingAppt._id}/consultation`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Consultation notes and prescription saved.');
      setEditingAppt(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save consultation record.');
    } finally {
      setSavingRecord(false);
    }
  };

  return (
    <DashboardShell
      requiredRole="operator"
      title="Patient Appointment Queue"
      description="Review incoming 30-minute bookings, update statuses, and issue consultation notes."
    >
      <div className="flex justify-end">
        <Link
          href="/operator/availability"
          className={cn(buttonVariants({ variant: 'outline' }))}
        >
          Manage Availability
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
          <p className="font-medium text-foreground">Your appointment queue is empty.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ensure your doctor profile is verified and your weekly availability is configured.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const start = new Date(appt.slotStart);
            const end = new Date(appt.slotEnd);
            const busy = updatingId === appt._id;

            return (
              <Card key={appt._id}>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
                  <div>
                    <CardTitle className="text-lg">{appt.patientName}</CardTitle>
                    <p className="text-xs text-muted-foreground">{appt.patientEmail}</p>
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
                  </div>
                  <p className="rounded-md bg-muted/40 p-2.5 text-xs">
                    <strong className="text-foreground">Symptoms / Reason:</strong> {appt.symptoms}
                  </p>

                  {appt.consultationNotes && (
                    <p className="rounded-md border border-teal-600/20 bg-teal-600/5 p-2.5 text-xs">
                      <strong className="text-foreground">Notes:</strong> {appt.consultationNotes}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    {appt.status === 'pending' && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleStatusChange(appt._id, 'confirmed')}
                          className="bg-teal-600 text-white hover:bg-teal-700"
                        >
                          {busy ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-1.5 size-3.5" />
                          )}
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleStatusChange(appt._id, 'rejected')}
                        >
                          <XCircle className="mr-1.5 size-3.5" />
                          Reject
                        </Button>
                      </>
                    )}
                    {appt.status === 'confirmed' && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleStatusChange(appt._id, 'completed')}
                        className="bg-teal-600 text-white hover:bg-teal-700"
                      >
                        {busy ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1.5 size-3.5" />
                        )}
                        Mark Completed
                      </Button>
                    )}
                    {(appt.status === 'confirmed' || appt.status === 'completed') && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openConsultationModal(appt)}
                      >
                        <FileText className="mr-1.5 size-3.5" />
                        {appt.consultationNotes ? 'Edit Notes / Rx' : 'Add Notes / Rx'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Consultation Notes & Prescription Modal */}
      {editingAppt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border bg-background p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">Consultation Notes & Prescription</h2>
                <p className="text-xs text-muted-foreground">
                  Patient: {editingAppt.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAppt(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConsultation} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="c-notes">Consultation Notes</Label>
                <textarea
                  id="c-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  required
                  placeholder="Clinical observations, recommendations, follow-up plan..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-meds">Prescription Medications (Optional)</Label>
                <Input
                  id="c-meds"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  placeholder="e.g., Paracetamol 500mg"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-inst">Dosage & Instructions (Optional)</Label>
                <Input
                  id="c-inst"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g., 1 tablet twice daily after meals for 5 days"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setEditingAppt(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingRecord}
                  className="bg-teal-600 text-white hover:bg-teal-700"
                >
                  {savingRecord ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 size-4" />
                  )}
                  Save Record
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
