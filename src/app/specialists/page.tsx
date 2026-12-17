import { Suspense } from 'react';
import { SpecialistDirectory } from '@/components/specialists/SpecialistDirectory';

export default function SpecialistsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-muted-foreground sm:px-6 lg:px-8">
          Loading specialist directory...
        </div>
      }
    >
      <SpecialistDirectory />
    </Suspense>
  );
}
