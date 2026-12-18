'use client';

import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { PaymentRecord } from '@/types';

const MAX_PENDING_POLLS = 5;
const POLL_INTERVAL_MS = 2000;

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(sessionId));
  const [error, setError] = useState<string | null>(
    sessionId ? null : 'Missing Stripe checkout session reference.',
  );

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    const loadPayment = () => {
      apiFetch<PaymentRecord>(`/api/payments/by-session/${encodeURIComponent(sessionId)}`)
        .then((res) => {
          if (!active) return;
          const nextPayment = res.data ?? null;
          setPayment(nextPayment);
          setError(null);
          setIsLoading(false);

          if (nextPayment?.status === 'pending' && attempts < MAX_PENDING_POLLS) {
            attempts += 1;
            timer = setTimeout(loadPayment, POLL_INTERVAL_MS);
          }
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Unable to verify payment status.');
          setIsLoading(false);
        });
    };

    void loadPayment();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId]);

  const needsReconciliation = payment?.status === 'paid' && Boolean(payment.requiresReconciliation);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="text-center">
          {isLoading ? (
            <Loader2 className="mx-auto mb-2 size-10 animate-spin text-teal-600" />
          ) : error || payment?.status === 'failed' || payment?.status === 'cancelled' ? (
            <AlertCircle className="mx-auto mb-2 size-10 text-destructive" />
          ) : needsReconciliation ? (
            <AlertCircle className="mx-auto mb-2 size-10 text-amber-600" />
          ) : payment?.status === 'paid' ? (
            <CheckCircle2 className="mx-auto mb-2 size-10 text-emerald-600" />
          ) : (
            <Clock className="mx-auto mb-2 size-10 text-amber-600" />
          )}
          <CardTitle>
            {isLoading
              ? 'Verifying Payment Status...'
              : error
                ? 'Verification Error'
                : payment?.status === 'paid'
                  ? needsReconciliation
                    ? 'Payment Received — Review Required'
                    : 'Payment Confirmed'
                  : payment?.status === 'failed'
                    ? 'Payment Failed'
                    : payment?.status === 'cancelled'
                      ? 'Payment Expired or Cancelled'
                      : 'Payment Processing'}
          </CardTitle>
          <CardDescription>
            {isLoading
              ? 'Retrieving confirmed payment status from MediBridge server...'
              : error
                ? error
                : payment?.status === 'paid'
                  ? needsReconciliation
                    ? payment.reconciliationReason ??
                      'Your payment was received, but this appointment is no longer active. Manual reconciliation is required; no automatic refund has been issued.'
                    : 'Your consultation payment has been verified by MediBridge.'
                  : payment?.status === 'failed'
                    ? payment.failureReason ?? 'Your payment attempt failed.'
                    : payment?.status === 'cancelled'
                      ? payment.failureReason ??
                        'This checkout session expired or was cancelled before payment was confirmed.'
                      : 'Your checkout has been completed. Waiting for Stripe webhook confirmation from MediBridge server.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {payment && (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Specialist</span>
                <span className="font-medium">{payment.doctorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-medium">{formatBDT(payment.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={payment.status === 'paid' ? 'default' : 'secondary'}>
                  {payment.status}
                </Badge>
              </div>
              {needsReconciliation && (
                <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                  Manual reconciliation is required before this payment can be resolved. No
                  automatic refund has been issued.
                </p>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/patient/appointments"
              className={cn(
                buttonVariants({ variant: 'default' }),
                'bg-teal-600 text-white hover:bg-teal-700',
              )}
            >
              My Appointments
            </Link>
            <Link
              href="/patient/dashboard"
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Patient Dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-muted-foreground">
          Loading payment status...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
