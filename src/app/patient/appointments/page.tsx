'use client';

import {
  AlertCircle,
  CalendarClock,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Star,
  Stethoscope,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch, downloadAppointmentInvoice } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { formatDhakaSlotRange } from '@/lib/date';
import { cn } from '@/lib/utils';
import type {
  Appointment,
  AppointmentStatus,
  CheckoutSessionResponse,
  ReviewItem,
} from '@/types';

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
  const [myReviews, setMyReviews] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const paymentInFlightRef = useRef(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<Appointment | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const reviewedByApptId = useMemo(() => {
    const map = new Map<string, ReviewItem>();
    for (const r of myReviews) {
      if (r.appointmentId) map.set(r.appointmentId, r);
    }
    return map;
  }, [myReviews]);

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
    Promise.all([
      apiFetch<Appointment[]>('/api/appointments/my'),
      apiFetch<ReviewItem[]>('/api/reviews/my').catch(() => null),
    ])
      .then(([apptRes, revRes]) => {
        if (!active) return;
        setAppointments(apptRes.data ?? []);
        setMyReviews(revRes?.data ?? []);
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
    if (paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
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
      const message = err instanceof Error ? err.message : 'Unable to start payment.';
      toast.error(message);
      if (message.toLowerCase().includes('expired')) {
        setRefreshTick((t) => t + 1);
      }
    } finally {
      paymentInFlightRef.current = false;
      setPayingId(null);
    }
  };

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

  const handleSubmitReview = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (reviewComment.trim().length < 5) {
      toast.error('Please write a review comment of at least 5 characters.');
      return;
    }

    setSubmittingReview(true);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: reviewTarget._id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      toast.success('Thank you! Your review has been submitted.');
      setReviewTarget(null);
      setReviewComment('');
      setReviewRating(5);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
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
            const canDownloadInvoice =
              appt.paymentStatus === 'paid' &&
              appt.status !== 'cancelled' &&
              appt.status !== 'rejected';
            const existingReview = reviewedByApptId.get(appt._id);
            const canReview = appt.status === 'completed' && !existingReview;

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
                      {formatDhakaSlotRange(appt.slotStart, appt.slotEnd)}
                    </span>
                    <span className="flex items-center gap-1.5 capitalize">
                      <Video className="size-4 text-teal-600" />
                      {appt.consultationType}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Stethoscope className="size-4 text-teal-600" />
                      Fee: {formatBDT(appt.consultationFee)}
                    </span>
                  </div>
                  <p className="rounded-md bg-muted/40 p-2.5 text-xs">
                    <strong className="text-foreground">Reason:</strong> {appt.symptoms}
                  </p>

                  {canPay && appt.paymentStatus === 'failed' && (
                    <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                      Your previous payment attempt failed or the checkout session expired before
                      payment was confirmed. You can retry payment while this appointment remains
                      active.
                    </p>
                  )}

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

                  {(canPay || canCancel || canReview || existingReview || canDownloadInvoice) && (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      {canDownloadInvoice && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={downloadingInvoiceId === appt._id}
                          onClick={() => void handleDownloadInvoice(appt._id)}
                        >
                          {downloadingInvoiceId === appt._id ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <Download className="mr-1.5 size-3.5" />
                          )}
                          Download Invoice
                        </Button>
                      )}
                      {existingReview && (
                        <Badge
                          variant="secondary"
                          className="gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        >
                          <Star className="size-3 fill-amber-500 text-amber-500" />
                          Reviewed ({existingReview.rating}/5)
                        </Badge>
                      )}
                      {canReview && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReviewTarget(appt);
                            setReviewRating(5);
                            setReviewComment('');
                          }}
                        >
                          <Star className="mr-1.5 size-3.5 text-amber-500" />
                          Leave Review
                        </Button>
                      )}
                      {canPay && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={payingId !== null || cancellingId === appt._id}
                          onClick={() => void handlePayNow(appt._id)}
                          className="bg-teal-600 text-white hover:bg-teal-700"
                        >
                          {payingId === appt._id ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="mr-1.5 size-3.5" />
                          )}
                          {payingId === appt._id
                            ? 'Redirecting to Checkout...'
                            : `${appt.paymentStatus === 'failed' ? 'Retry Payment' : 'Pay Now'} (${formatBDT(appt.consultationFee)})`}
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={cancellingId === appt._id || payingId === appt._id}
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

      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">Rate Your Consultation</h2>
                <p className="text-xs text-muted-foreground">
                  Specialist: {reviewTarget.doctorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
                aria-label="Close review modal"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label>Rating (1–5)</Label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="rounded-md p-1 hover:bg-muted"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={cn(
                          'size-6',
                          star <= reviewRating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-muted-foreground',
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs text-muted-foreground">{reviewRating} / 5</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="review-comment">Your Feedback</Label>
                <textarea
                  id="review-comment"
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this specialist..."
                  required
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-teal-600 text-white hover:bg-teal-700"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Review'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
