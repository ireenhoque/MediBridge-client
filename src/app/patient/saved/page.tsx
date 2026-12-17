'use client';

import { AlertCircle, Heart } from 'lucide-react';
import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { Button, buttonVariants } from '@/components/ui/button';
import { useSavedSpecialists } from '@/hooks/useSavedSpecialists';
import { cn } from '@/lib/utils';

export default function PatientSavedSpecialistsPage() {
  const { savedDoctors, isLoading, error, pendingId, toggleSave, reload } =
    useSavedSpecialists();

  return (
    <DashboardShell
      requiredRole="patient"
      title="Saved Specialists"
      description="Your bookmarked medical specialists for quick profile access and booking."
    >
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mb-2 size-7 text-destructive" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button type="button" variant="outline" className="mt-4" onClick={reload}>
            Retry
          </Button>
        </div>
      ) : savedDoctors.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-12 text-center">
          <Heart className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No saved specialists yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Bookmark specialists from the directory to compare fees, ratings, and book quickly.
          </p>
          <Link
            href="/specialists"
            className={cn(
              buttonVariants({ variant: 'default' }),
              'mt-4 bg-teal-600 text-white hover:bg-teal-700',
            )}
          >
            Browse Specialists
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {savedDoctors.map((doctor) => (
            <SpecialistCard
              key={doctor._id}
              specialist={doctor}
              isSaved
              isSaving={pendingId === doctor._id}
              onToggleSave={(doc) => void toggleSave(doc)}
            />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
