import { XCircle } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-12">
      <Card className="w-full text-center">
        <CardHeader>
          <XCircle className="mx-auto mb-2 size-10 text-amber-600" />
          <CardTitle>Payment Cancelled</CardTitle>
          <CardDescription>
            Your Stripe Checkout session was cancelled. No charges were completed.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Link
            href="/patient/appointments"
            className={cn(
              buttonVariants({ variant: 'default' }),
              'bg-teal-600 text-white hover:bg-teal-700',
            )}
          >
            Return to My Appointments
          </Link>
          <Link
            href="/patient/dashboard"
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Patient Dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
