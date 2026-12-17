'use client';

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Languages,
  MapPin,
  RotateCcw,
  Search,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api';
import type {
  Department,
  DoctorProfile,
  PaginatedDoctorsResponse,
  PaginationMeta,
} from '@/types';

type SortOption = 'newest' | 'fee-asc' | 'fee-desc' | 'exp-desc' | 'rating-desc';

const CONSULTATION_LABELS = {
  'in-person': 'In-Person Only',
  online: 'Online Video',
  both: 'Online & In-Person',
} as const;

export function SpecialistDirectory() {
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('q') ?? '');
  const [department, setDepartment] = useState(searchParams.get('department') ?? 'all');
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [minFee, setMinFee] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [specialists, setSpecialists] = useState<DoctorProfile[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpecialist, setSelectedSpecialist] = useState<DoctorProfile | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    apiFetch<Department[]>('/api/departments')
      .then((res) => {
        if (active && res.data) {
          setDepartments(res.data);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const [refreshTick, setRefreshTick] = useState(0);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (department && department !== 'all') params.set('department', department);
    if (location.trim()) params.set('location', location.trim());
    if (minFee.trim()) params.set('minFee', minFee.trim());
    if (maxFee.trim()) params.set('maxFee', maxFee.trim());
    params.set('sort', sortBy);
    params.set('page', String(page));
    params.set('limit', '9');
    return params.toString();
  }, [debouncedSearch, department, location, minFee, maxFee, sortBy, page]);

  useEffect(() => {
    let active = true;
    const qs = buildQueryString();
    apiFetch<PaginatedDoctorsResponse>(`/api/doctors?${qs}`)
      .then((res) => {
        if (!active) return;
        setSpecialists(res.data?.items ?? []);
        if (res.data?.pagination) {
          setPagination(res.data.pagination);
        }
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load specialists.');
        setSpecialists([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildQueryString, refreshTick]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  // Open specialist modal if ?specialist=<id> is provided
  const specialistIdParam = searchParams.get('specialist');
  useEffect(() => {
    if (!specialistIdParam) return;
    let active = true;
    apiFetch<DoctorProfile>(`/api/doctors/${specialistIdParam}`)
      .then((res) => {
        if (active && res.data) {
          setSelectedSpecialist(res.data);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [specialistIdParam]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDepartment('all');
    setLocation('');
    setMinFee('');
    setMaxFee('');
    setSortBy('newest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(searchInput) ||
    department !== 'all' ||
    Boolean(location) ||
    Boolean(minFee) ||
    Boolean(maxFee) ||
    sortBy !== 'newest';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Find Verified Medical Specialists
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Search verified specialists by name, medical department, city, and consultation fee.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-4 rounded-xl border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="spec-search">Search Name or Specialty</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="spec-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="e.g., Cardiology or Dr. Rahman..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spec-dept">Department</Label>
          <select
            id="spec-dept"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept.slug}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spec-loc">Location</Label>
          <Input
            id="spec-loc"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            placeholder="City (e.g. Dhaka)"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="spec-min-fee">Min ($)</Label>
            <Input
              id="spec-min-fee"
              type="number"
              min={0}
              value={minFee}
              onChange={(e) => {
                setMinFee(e.target.value);
                setPage(1);
              }}
              placeholder="0"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="spec-max-fee">Max ($)</Label>
            <Input
              id="spec-max-fee"
              type="number"
              min={0}
              value={maxFee}
              onChange={(e) => {
                setMaxFee(e.target.value);
                setPage(1);
              }}
              placeholder="200"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spec-sort">Sort By</Label>
          <select
            id="spec-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortOption);
              setPage(1);
            }}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="newest">Newest</option>
            <option value="fee-asc">Fee: Low to High</option>
            <option value="fee-desc">Fee: High to Low</option>
            <option value="exp-desc">Experience</option>
            <option value="rating-desc">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Results count & reset */}
      <div className="mb-6 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isLoading ? (
            'Searching specialists...'
          ) : (
            <>
              Showing <strong className="text-foreground">{specialists.length}</strong> of{' '}
              <strong className="text-foreground">{pagination.total}</strong> verified specialists
            </>
          )}
        </span>
        {hasActiveFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="mr-1.5 size-3.5" />
            Reset Filters
          </Button>
        )}
      </div>

      {/* Loading / Error / Empty / Grid */}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 p-10 text-center">
          <AlertCircle className="mb-2 size-8 text-destructive" />
          <p className="font-medium text-foreground">Unable to load specialists</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button type="button" variant="outline" className="mt-4" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      ) : specialists.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-12 text-center">
          <p className="text-base font-medium text-foreground">
            No verified specialists found.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasActiveFilters
              ? 'Try clearing your search term or widening the fee, department, or location filters.'
              : 'Verified specialist profiles will appear here once approved by an administrator.'}
          </p>
          {hasActiveFilters && (
            <Button type="button" variant="outline" className="mt-4" onClick={resetFilters}>
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {specialists.map((specialist) => (
              <SpecialistCard
                key={specialist._id}
                specialist={specialist}
                onViewProfile={setSelectedSpecialist}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="mr-1 size-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page <strong className="text-foreground">{pagination.page}</strong> of{' '}
                <strong className="text-foreground">{pagination.totalPages}</strong>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Next
                <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
          )}
        </>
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
                <Badge
                  variant="secondary"
                  className="mb-2 gap-1 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="size-3" />
                  Verified Specialist
                </Badge>
                <h2 id="specialist-modal-title" className="text-xl font-bold text-foreground">
                  {selectedSpecialist.fullName}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {selectedSpecialist.qualifications} · Reg: {selectedSpecialist.registrationNumber}
                </p>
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
                  <span>
                    {selectedSpecialist.specialty} ({selectedSpecialist.experienceYears} yrs)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 text-teal-600" />
                  <span>
                    {selectedSpecialist.clinicName}, {selectedSpecialist.location}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Video className="size-4 text-teal-600" />
                  <span>{CONSULTATION_LABELS[selectedSpecialist.consultationType]}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Languages className="size-4 text-teal-600" />
                  <span>{selectedSpecialist.languages.join(', ')}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-teal-600" />
              <span>
                Slot selection and appointment booking will be enabled in the next stage.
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
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
