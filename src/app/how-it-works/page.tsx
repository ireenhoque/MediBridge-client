import { ArrowRight, CalendarCheck, ShieldCheck, Stethoscope, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HOW_IT_WORKS_STEPS } from '@/lib/demo-data';
import { cn } from '@/lib/utils';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
        <Badge variant="secondary">Platform Workflow</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          How MediBridge Works
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Designed to make specialist discovery, slot scheduling, and consultation follow-up
          straightforward for patients, doctors, and clinic administrators.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {HOW_IT_WORKS_STEPS.map((item) => (
          <Card key={item.step} className="h-full">
            <CardHeader>
              <span className="text-xs font-bold tracking-wider text-teal-600">
                STEP {item.step}
              </span>
              <CardTitle className="text-lg">{item.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="space-y-2">
            <UserCheck className="size-6 text-teal-600" />
            <CardTitle className="text-lg">For Patients</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Compare specialists by department, location, and consultation fee, book open slots,
            and keep track of upcoming appointments and receipts in one place.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-2">
            <Stethoscope className="size-6 text-teal-600" />
            <CardTitle className="text-lg">For Specialists & Clinics</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Register as a doctor/operator, complete credential verification, publish non-overlapping
            consultation slots, and manage patient queues cleanly.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-2">
            <ShieldCheck className="size-6 text-teal-600" />
            <CardTitle className="text-lg">For Governance & Safety</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Role-based access control and administrator verification ensure only approved
            specialists appear in live booking workflows.
          </CardContent>
        </Card>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-4 rounded-2xl border bg-muted/30 p-8 text-center">
        <CalendarCheck className="size-6 text-teal-600" />
        <p className="text-sm font-medium text-foreground">
          Ready to explore available medical departments and specialist profiles?
        </p>
        <Link
          href="/specialists"
          className={cn(
            buttonVariants({ variant: 'default', size: 'default' }),
            'bg-teal-600 text-white hover:bg-teal-700',
          )}
        >
          Find Specialists
          <ArrowRight className="ml-2 size-4" />
        </Link>
      </div>
    </div>
  );
}
