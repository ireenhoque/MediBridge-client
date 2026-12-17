import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { DepartmentIcon } from '@/components/shared/DepartmentIcon';
import { HeroSearchForm } from '@/components/shared/HeroSearchForm';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DEMO_DEPARTMENTS,
  DEMO_SPECIALISTS,
  DEMO_TESTIMONIALS,
  HOW_IT_WORKS_STEPS,
} from '@/lib/demo-data';
import { cn } from '@/lib/utils';

export default function HomePage() {
  const featuredSpecialists = DEMO_SPECIALISTS.slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="border-b bg-gradient-to-b from-teal-50/70 via-background to-background dark:from-teal-950/20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge
              variant="secondary"
              className="mb-4 inline-flex items-center gap-1.5 border border-teal-600/20 bg-teal-600/10 px-3 py-1 text-teal-700 dark:text-teal-300"
            >
              <ShieldCheck className="size-3.5" />
              <span>Structured Telehealth & Specialist Scheduling</span>
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Connect with medical specialists,{' '}
              <span className="text-teal-600">book with clarity</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              MediBridge brings together specialist discovery, transparent consultation fees,
              conflict-free time slots, and organized patient care in one accessible platform.
            </p>

            <HeroSearchForm />

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/specialists"
                className={cn(
                  buttonVariants({ variant: 'default', size: 'lg' }),
                  'bg-teal-600 text-white hover:bg-teal-700',
                )}
              >
                Browse All Specialists
                <ArrowRight className="ml-2 size-4" />
              </Link>
              <Link
                href="/how-it-works"
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
              >
                How MediBridge Works
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Specialists (Demo Preview) */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="outline" className="mb-2">
              Demo Preview Profiles
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Featured Medical Specialists
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sample specialist profiles illustrating fee transparency, clinic locations, and
              consultation modes.
            </p>
          </div>
          <Link
            href="/specialists"
            className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}
          >
            View Directory
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredSpecialists.map((specialist) => (
            <SpecialistCard key={specialist.id} specialist={specialist} />
          ))}
        </div>
      </section>

      {/* Medical Departments */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Browse by Medical Department
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Explore clinical specialties and jump directly to matching specialists.
              </p>
            </div>
            <Link
              href="/departments"
              className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}
            >
              All Departments
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_DEPARTMENTS.map((dept) => (
              <Link
                key={dept.slug}
                href={`/specialists?department=${dept.slug}`}
                className="group block h-full"
              >
                <Card className="h-full transition-all group-hover:border-teal-600/40 group-hover:shadow-md">
                  <CardHeader className="flex flex-row items-center gap-3 pb-2">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-600/10 text-teal-700 dark:text-teal-300">
                      <DepartmentIcon iconName={dept.iconName} />
                    </div>
                    <CardTitle className="text-lg">{dept.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {dept.description}
                    </p>
                    <span className="inline-flex items-center text-xs font-medium text-teal-600 group-hover:underline">
                      Explore {dept.name} specialists
                      <ArrowRight className="ml-1 size-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How MediBridge Works
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            A clear four-step workflow designed for both patients and clinical specialists.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <Card key={item.step} className="h-full">
              <CardHeader>
                <span className="text-xs font-bold tracking-wider text-teal-600">
                  STEP {item.step}
                </span>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Trust & Testimonials */}
      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-3">
            <Card className="bg-background">
              <CardHeader className="space-y-2">
                <ShieldCheck className="size-6 text-teal-600" />
                <CardTitle className="text-lg">Credential Verification</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Doctor and clinic operator accounts begin in a pending verification state until
                reviewed by a platform administrator.
              </CardContent>
            </Card>
            <Card className="bg-background">
              <CardHeader className="space-y-2">
                <CalendarCheck className="size-6 text-teal-600" />
                <CardTitle className="text-lg">Conflict-Free Scheduling</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Time-slot validation prevents overlapping clinic schedules and protects confirmed
                appointments against double-booking.
              </CardContent>
            </Card>
            <Card className="bg-background">
              <CardHeader className="space-y-2">
                <Lock className="size-6 text-teal-600" />
                <CardTitle className="text-lg">Role-Based Access Control</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Dedicated patient, specialist, and admin workflows ensure sensitive clinical and
                billing actions stay strictly authorized.
              </CardContent>
            </Card>
          </div>

          <div className="mt-12">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  Sample Care Experiences (Demo Preview)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Illustrative feedback examples representing planned patient and specialist
                  workflows.
                </p>
              </div>
              <Sparkles className="hidden size-5 text-teal-600 sm:block" />
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {DEMO_TESTIMONIALS.map((item) => (
                <Card key={item.id} className="h-full bg-background">
                  <CardContent className="flex h-full flex-col justify-between gap-4 pt-6">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="flex items-center gap-2 border-t pt-3">
                      <CheckCircle2 className="size-4 shrink-0 text-teal-600" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">{item.author}</p>
                        <p className="text-[11px] text-muted-foreground">{item.context}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
