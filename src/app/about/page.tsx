import { Building2, HeartHandshake, Lock, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl space-y-4">
        <Badge variant="secondary">About MediBridge</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Bridging patients and specialist care with transparency
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          MediBridge is a healthcare appointment booking and telehealth coordination platform built
          to simplify how patients discover verified medical specialists, compare consultation fees,
          and manage both online and in-clinic visits.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="space-y-2">
            <HeartHandshake className="size-6 text-teal-600" />
            <CardTitle>Our Mission</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Reduce friction in specialist care by providing clear department navigation, upfront
            consultation pricing, and reliable appointment scheduling without phone-tag or
            double-booked slots.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-2">
            <ShieldCheck className="size-6 text-teal-600" />
            <CardTitle>Clinical Verification Standards</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Every specialist account starts in a pending verification state until an administrator
            reviews submitted credentials, keeping public listings trustworthy.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-2">
            <Lock className="size-6 text-teal-600" />
            <CardTitle>Security & Role Separation</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Patients, doctors/operators, and administrators operate with strict role-based
            permissions and session-backed authentication.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-2">
            <Building2 className="size-6 text-teal-600" />
            <CardTitle>Designed for Modern Clinics</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Supports both in-person clinic visits and online video consultations so independent
            specialists and partner clinics can manage schedules in one place.
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/specialists"
          className={cn(
            buttonVariants({ variant: 'default', size: 'lg' }),
            'bg-teal-600 text-white hover:bg-teal-700',
          )}
        >
          Browse Specialists
        </Link>
        <Link
          href="/contact"
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
        >
          Contact Support
        </Link>
      </div>
    </div>
  );
}
