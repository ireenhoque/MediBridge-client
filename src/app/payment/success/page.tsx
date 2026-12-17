'use client';

import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { PaymentRecord } from '@/types';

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

    apiFetch<PaymentRecord>(`/api/payments/by-session/${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (!active) return;
        setPayment(res.data ?? null);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to verify payment status.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="text-center">
          {isLoading ? (
            <Loader2 className="mx-auto mb-2 size-10 animate-spin text-teal-600" />
          ) : error || payment?.status === 'failed' || payment?.status === 'cancelled' ? (
            <AlertCircle className="mx-auto mb-2 size-10 text-destructive" />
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
                  ? 'Payment Confirmed'
                  : payment?.status === 'failed'
                    ? 'Payment Failed'
                    : payment?.status === 'cancelled'
                      ? 'Payment Cancelled'
                      : 'Payment Processing'}
          </CardTitle>
          <CardDescription>
            {isLoading
              ? 'Retrieving confirmed payment status from MediBridge server...'
              : error
                ? error
                : payment?.status === 'paid'
                  ? 'Your consultation payment has been verified.'
                  : payment?.status === 'failed'
                    ? payment.failureReason ?? 'Your payment attempt failed.'
                    : payment?.status === 'cancelled'
                      ? 'This checkout session expired or was cancelled.'
                      : 'Your checkout completed. Waiting for Stripe webhook confirmation.'}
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
                <span className="font-medium">
                  {payment.amount} {payment.currency.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={payment.status === 'paid' ? 'default' : 'secondary'}>
                  {payment.status}
                </Badge>
              </div>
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
