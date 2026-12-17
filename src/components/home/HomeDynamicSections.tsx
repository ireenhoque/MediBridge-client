'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DepartmentIcon } from '@/components/shared/DepartmentIcon';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSavedSpecialists } from '@/hooks/useSavedSpecialists';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Department, DoctorProfile, PaginatedDoctorsResponse } from '@/types';

export function HomeDynamicSections() {
  const { isPatient, savedIds, pendingId, toggleSave } = useSavedSpecialists();
  const [specialists, setSpecialists] = useState<DoctorProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch<PaginatedDoctorsResponse>('/api/doctors?limit=3').catch(() => null),
      apiFetch<Department[]>('/api/departments').catch(() => null),
    ])
      .then(([docRes, deptRes]) => {
        if (!active) return;
        setSpecialists(docRes?.data?.items ?? []);
        setDepartments(deptRes?.data ?? []);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {/* Featured Specialists */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Featured Verified Specialists
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Approved specialists with transparent consultation fees and clinic details.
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

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-60 animate-pulse rounded-xl border bg-muted/40" />
            ))}
          </div>
        ) : specialists.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/20 p-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No verified specialists are listed yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Specialists will appear here once their profiles are approved by an administrator.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {specialists.map((specialist) => (
              <SpecialistCard
                key={specialist._id}
                specialist={specialist}
                isSaved={savedIds.has(specialist._id)}
                isSaving={pendingId === specialist._id}
                onToggleSave={isPatient ? (doc) => void toggleSave(doc) : undefined}
              />
            ))}
          </div>
        )}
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

          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-40 animate-pulse rounded-xl border bg-muted/40" />
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-background p-10 text-center">
              <p className="text-sm font-medium text-foreground">
                No active departments available yet.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept) => (
                <Link
                  key={dept._id}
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
          )}
        </div>
      </section>
    </>
  );
}
