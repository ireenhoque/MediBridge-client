'use client';

import { AlertCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DepartmentIcon } from '@/components/shared/DepartmentIcon';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Department } from '@/types';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    apiFetch<Department[]>('/api/departments')
      .then((res) => {
        if (active) {
          setDepartments(res.data ?? []);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load departments.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl space-y-3">
        <Badge variant="secondary">Clinical Specialties</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Medical Departments
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Select a department to explore common consultation areas and browse matching verified
          specialists.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-60 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 p-10 text-center">
          <AlertCircle className="mb-2 size-8 text-destructive" />
          <p className="font-medium text-foreground">Unable to load departments</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button type="button" variant="outline" className="mt-4" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-12 text-center">
          <p className="text-base font-medium text-foreground">No active departments available.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Departments will appear here once added or seeded by an administrator.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <Card key={dept._id} className="flex h-full flex-col justify-between">
              <CardHeader className="space-y-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-teal-600/10 text-teal-700 dark:text-teal-300">
                  <DepartmentIcon iconName={dept.iconName} className="size-6" />
                </div>
                <CardTitle className="text-xl">{dept.name}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {dept.description}
                </p>
                {dept.commonConditions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dept.commonConditions.map((condition) => (
                      <Badge key={condition} variant="outline" className="text-xs font-normal">
                        {condition}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>

              <CardFooter className="border-t pt-4">
                <Link
                  href={`/specialists?department=${dept.slug}`}
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'default' }),
                    'w-full bg-teal-600 text-white hover:bg-teal-700',
                  )}
                >
                  Browse {dept.name} Specialists
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
