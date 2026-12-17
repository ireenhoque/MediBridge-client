'use client';

import {
  CalendarClock,
  Info,
  MapPin,
  RotateCcw,
  Search,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DEMO_DEPARTMENTS,
  DEMO_SPECIALISTS,
  type DemoSpecialist,
} from '@/lib/demo-data';

type SortOption = 'default' | 'fee-asc' | 'fee-desc' | 'exp-desc';

export function SpecialistDirectory() {
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialDept = searchParams.get('department') ?? 'all';
  const initialLocation = searchParams.get('location') ?? 'all';
  const initialSpecialistId = searchParams.get('specialist');

  const [query, setQuery] = useState(initialQuery);
  const [department, setDepartment] = useState(initialDept);
  const [location, setLocation] = useState(initialLocation);
  const [maxFee, setMaxFee] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [selectedSpecialist, setSelectedSpecialist] = useState<DemoSpecialist | null>(() => {
    if (!initialSpecialistId) return null;
    return DEMO_SPECIALISTS.find((s) => s.id === initialSpecialistId) ?? null;
  });

  const locations = useMemo(
    () => Array.from(new Set(DEMO_SPECIALISTS.map((s) => s.location))),
    [],
  );

  const filteredSpecialists = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const normalizedLocation = location.toLowerCase();

    const matches = DEMO_SPECIALISTS.filter((spec) => {
      if (normalizedQuery) {
        const haystack =
          `${spec.name} ${spec.specialty} ${spec.qualification} ${spec.clinicName} ${spec.location}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      if (department !== 'all' && spec.departmentSlug !== department) {
        return false;
      }

      if (
        normalizedLocation !== 'all' &&
        !spec.location.toLowerCase().includes(normalizedLocation)
      ) {
        return false;
      }

      if (maxFee === 'under-45' && spec.consultationFee >= 45) return false;
      if (maxFee === 'under-65' && spec.consultationFee >= 65) return false;
      if (maxFee === '65-plus' && spec.consultationFee < 65) return false;

      return true;
    });

    const sorted = [...matches];
    if (sortBy === 'fee-asc') {
      sorted.sort((a, b) => a.consultationFee - b.consultationFee);
    } else if (sortBy === 'fee-desc') {
      sorted.sort((a, b) => b.consultationFee - a.consultationFee);
    } else if (sortBy === 'exp-desc') {
      sorted.sort((a, b) => b.experienceYears - a.experienceYears);
    }
    return sorted;
  }, [query, department, location, maxFee, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setDepartment('all');
    setLocation('all');
    setMaxFee('all');
    setSortBy('default');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Find Medical Specialists
          </h1>
          <Badge variant="secondary">Demo Preview Data</Badge>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Filter specialists by department, city, and consultation fee. Live specialist listings
          and real-time slot booking will connect in the next stage.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-4 rounded-xl border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="spec-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="spec-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, specialty, or clinic..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spec-dept">Department</Label>
          <select
            id="spec-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Departments</option>
            {DEMO_DEPARTMENTS.map((dept) => (
              <option key={dept.slug} value={dept.slug}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spec-loc">Location</Label>
          <select
            id="spec-loc"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="spec-fee">Fee Range</Label>
            <select
              id="spec-fee"
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Any Fee</option>
              <option value="under-45">Under $45</option>
              <option value="under-65">Under $65</option>
              <option value="65-plus">$65+</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="spec-sort">Sort By</Label>
            <select
              id="spec-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="default">Featured</option>
              <option value="fee-asc">Fee: Low–High</option>
              <option value="fee-desc">Fee: High–Low</option>
              <option value="exp-desc">Experience</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results count & reset */}
      <div className="mb-6 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing <strong className="text-foreground">{filteredSpecialists.length}</strong> of{' '}
          {DEMO_SPECIALISTS.length} sample specialists
        </span>
        {(query || department !== 'all' || location !== 'all' || maxFee !== 'all' || sortBy !== 'default') && (
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="mr-1.5 size-3.5" />
            Reset Filters
          </Button>
        )}
      </div>

      {/* Grid or Empty state */}
      {filteredSpecialists.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-12 text-center">
          <p className="text-base font-medium text-foreground">
            No sample specialists match your current filters.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search term or widening the fee and location filters.
          </p>
          <Button type="button" variant="outline" className="mt-4" onClick={resetFilters}>
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSpecialists.map((specialist) => (
            <SpecialistCard
              key={specialist.id}
              specialist={specialist}
              onViewProfile={setSelectedSpecialist}
            />
          ))}
        </div>
      )}

      {/* Specialist Profile Preview Modal */}
      {selectedSpecialist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="specialist-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border bg-background p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge variant="secondary" className="mb-2">
                  Demo Profile Preview
                </Badge>
                <h2 id="specialist-modal-title" className="text-xl font-bold text-foreground">
                  {selectedSpecialist.name}
                </h2>
                <p className="text-sm text-muted-foreground">{selectedSpecialist.qualification}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpecialist(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close profile preview"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 border-y py-4 text-sm">
              <p className="leading-relaxed text-muted-foreground">{selectedSpecialist.bio}</p>
              <div className="grid gap-2 pt-2 text-muted-foreground sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Stethoscope className="size-4 text-teal-600" />
                  <span>{selectedSpecialist.specialty}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 text-teal-600" />
                  <span>
                    {selectedSpecialist.clinicName}, {selectedSpecialist.location}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Video className="size-4 text-teal-600" />
                  <span>{selectedSpecialist.modes.join(' & ')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarClock className="size-4 text-teal-600" />
                  <span>{selectedSpecialist.nextAvailable}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-teal-600" />
              <span>
                This is a Stage 2 demo profile. Live slot reservation and checkout will be enabled
                when the booking backend is connected.
              </span>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Consultation Fee</p>
                <p className="text-xl font-bold text-foreground">
                  ${selectedSpecialist.consultationFee}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setSelectedSpecialist(null)}
                className="bg-teal-600 text-white hover:bg-teal-700"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
