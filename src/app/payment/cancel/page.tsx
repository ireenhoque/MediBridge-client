import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-12">
      <Card className="w-full text-center">
        <CardHeader>
          <AlertCircle className="mx-auto mb-2 size-10 text-amber-600" />
          <CardTitle>Checkout Closed</CardTitle>
          <CardDescription>
            You left Stripe Checkout. Leaving Checkout does not automatically cancel your
            appointment or confirm whether a payment was completed. MediBridge only shows a
            payment as confirmed after Stripe notifies our server and the payment is verified.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            If you completed a payment, your appointment status will update after server
            verification. Otherwise, return to My Appointments to check the latest status and
            retry payment if the appointment is still active and eligible.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
