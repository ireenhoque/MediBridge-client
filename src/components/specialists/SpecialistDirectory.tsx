'use client';

import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Languages,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  Star,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { SpecialistCard } from '@/components/shared/SpecialistCard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useSavedSpecialists } from '@/hooks/useSavedSpecialists';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import { formatDhakaDate, formatDhakaTime, getDhakaDateStr } from '@/lib/date';
import { cn } from '@/lib/utils';
import type {
  Appointment,
  CheckoutSessionResponse,
  Department,
  DoctorProfile,
  DoctorSlotsResponse,
  PaginatedDoctorReviewsResponse,
  PaginatedDoctorsResponse,
  PaginationMeta,
  ReviewItem,
  TimeSlot,
} from '@/types';

type SortOption = 'newest' | 'fee-asc' | 'fee-desc' | 'exp-desc' | 'rating-desc';

const CONSULTATION_LABELS = {
  'in-person': 'In-Person Only',
  online: 'Online Video',
  both: 'Online & In-Person',
} as const;

function getTodayStr(): string {
  return getDhakaDateStr();
}

export function SpecialistDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { isPatient, savedIds, pendingId, toggleSave } = useSavedSpecialists();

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
  const [refreshTick, setRefreshTick] = useState(0);

  // Booking modal state
  const [selectedSpecialist, setSelectedSpecialist] = useState<DoctorProfile | null>(null);
  const [bookingDate, setBookingDate] = useState(getTodayStr);
  const [slotsData, setSlotsData] = useState<DoctorSlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [consultationType, setConsultationType] = useState<'online' | 'in-person'>('online');
  const [contactPhone, setContactPhone] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingConflict, setBookingConflict] = useState<string | null>(null);

  // Public doctor reviews state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsStats, setReviewsStats] = useState<{
    averageRating: number;
    reviewCount: number;
  }>({ averageRating: 0, reviewCount: 0 });
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsTotalPages, setReviewsTotalPages] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);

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

  const openSpecialistModal = useCallback((specialist: DoctorProfile) => {
    setSelectedSpecialist(specialist);
    setSlotsLoading(true);
    setSlotsError(null);
    setSelectedSlot(null);
    setBookingConflict(null);
    setReviewsPage(1);
    setReviewsLoading(true);
    setReviews([]);
    setReviewsStats({
      averageRating: specialist.averageRating,
      reviewCount: specialist.reviewCount,
    });
  }, []);

  // Open specialist modal if ?specialist=<id> is provided
  const specialistIdParam = searchParams.get('specialist');
  useEffect(() => {
    if (!specialistIdParam) return;
    let active = true;
    apiFetch<DoctorProfile>(`/api/doctors/${specialistIdParam}`)
      .then((res) => {
        if (active && res.data) {
          openSpecialistModal(res.data);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [specialistIdParam, openSpecialistModal]);

  // Fetch 30-min slots whenever selectedSpecialist or bookingDate changes
  useEffect(() => {
    if (!selectedSpecialist) return;
    let active = true;

    apiFetch<DoctorSlotsResponse>(
      `/api/slots/doctor/${selectedSpecialist._id}?date=${bookingDate}`,
    )
      .then((res) => {
        if (!active) return;
        const payload = res.data ?? null;
        setSlotsData(payload);
        setSlotsError(null);
        if (payload && payload.consultationTypes.length > 0) {
          setConsultationType(payload.consultationTypes[0]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setSlotsError(err instanceof Error ? err.message : 'Unable to load slots.');
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSpecialist, bookingDate]);

  // Fetch public paginated reviews for selectedSpecialist
  useEffect(() => {
    if (!selectedSpecialist) return;
    let active = true;

    apiFetch<PaginatedDoctorReviewsResponse>(
      `/api/reviews/doctor/${selectedSpecialist._id}?page=${reviewsPage}&limit=3`,
    )
      .then((res) => {
        if (!active || !res.data) return;
        setReviews(res.data.items);
        setReviewsStats({
          averageRating: res.data.averageRating,
          reviewCount: res.data.reviewCount,
        });
        setReviewsTotalPages(res.data.pagination.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setReviews([]);
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSpecialist, reviewsPage]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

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

  const handleBookAppointment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedSpecialist) return;

    if (!selectedSlot) {
      const msg = 'Please select an available 30-minute consultation slot first.';
      setBookingConflict(msg);
      toast.error(msg);
      return;
    }

    if (symptoms.trim().length < 5) {
      const msg = 'Please describe your symptoms or reason for visit (at least 5 characters).';
      setBookingConflict(msg);
      toast.error(msg);
      return;
    }

    setBookingSubmitting(true);
    setBookingConflict(null);

    try {
      const apptRes = await apiFetch<Appointment>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: selectedSpecialist._id,
          slotStart: selectedSlot.startTime,
          consultationType,
          symptoms: symptoms.trim(),
          ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
          ...(medicalHistory.trim() ? { medicalHistory: medicalHistory.trim() } : {}),
        }),
      });

      const createdId = apptRes.data?._id;
      if (createdId) {
        try {
          const checkoutRes = await apiFetch<CheckoutSessionResponse>(
            '/api/payments/checkout-session',
            {
              method: 'POST',
              body: JSON.stringify({ appointmentId: createdId }),
            },
          );
          if (checkoutRes.data?.checkoutUrl) {
            toast.success('Appointment reserved! Redirecting to Stripe payment...');
            window.location.href = checkoutRes.data.checkoutUrl;
            return;
          }
        } catch {
          // Stripe may be unconfigured in local dev; fall back to Appointments page
        }
      }

      toast.success('Appointment booked! Status is pending confirmation.');
      setSelectedSpecialist(null);
      setContactPhone('');
      setSymptoms('');
      setMedicalHistory('');
      setSelectedSlot(null);
      router.push('/patient/appointments');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to book appointment.';
      setBookingConflict(msg);
      toast.error(msg);
      // Refresh slots in case of 409 collision
      apiFetch<DoctorSlotsResponse>(
        `/api/slots/doctor/${selectedSpecialist._id}?date=${bookingDate}`,
      )
        .then((res) => setSlotsData(res.data ?? null))
        .catch(() => undefined);
    } finally {
      setBookingSubmitting(false);
    }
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
          Search verified specialists by name, medical department, city, and consultation fee,
          then select an available 30-minute slot.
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
            <Label htmlFor="spec-min-fee">Min (৳)</Label>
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
            <Label htmlFor="spec-max-fee">Max (৳)</Label>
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
                onViewProfile={openSpecialistModal}
                isSaved={savedIds.has(specialist._id)}
                isSaving={pendingId === specialist._id}
                onToggleSave={isPatient ? (doc) => void toggleSave(doc) : undefined}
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

      {/* Specialist Profile & Slot Booking Modal */}
      {selectedSpecialist && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="specialist-modal-title"
        >
          <div className="my-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border bg-background p-6 shadow-xl">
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
              <div className="flex items-center gap-2">
                {isPatient && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pendingId === selectedSpecialist._id}
                    onClick={() => void toggleSave(selectedSpecialist)}
                  >
                    {pendingId === selectedSpecialist._id ? (
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
                    ) : (
                      <Heart
                        className={cn(
                          'mr-1.5 size-4',
                          savedIds.has(selectedSpecialist._id)
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-muted-foreground',
                        )}
                      />
                    )}
                    {savedIds.has(selectedSpecialist._id) ? 'Saved' : 'Save'}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedSpecialist(null)}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Close profile modal"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-y py-4 text-sm">
              <p className="leading-relaxed text-muted-foreground">{selectedSpecialist.bio}</p>
              <div className="grid gap-2 pt-1 text-muted-foreground sm:grid-cols-2">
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

            {/* 30-Minute Slot Selection & Booking */}
            <form onSubmit={handleBookAppointment} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="booking-date">Select Date</Label>
                  <Input
                    id="booking-date"
                    type="date"
                    min={getTodayStr()}
                    value={bookingDate}
                    onChange={(e) => {
                      setBookingDate(e.target.value);
                      setSelectedSlot(null);
                      setSlotsLoading(true);
                      setBookingConflict(null);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="booking-mode">Consultation Type</Label>
                  <select
                    id="booking-mode"
                    value={consultationType}
                    onChange={(e) =>
                      setConsultationType(e.target.value as 'online' | 'in-person')
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {(slotsData?.consultationTypes ?? ['online', 'in-person']).map((mode) => (
                      <option key={mode} value={mode}>
                        {mode === 'online' ? 'Online Video Consultation' : 'In-Person Clinic Visit'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5">
                    <CalendarClock className="size-4 text-teal-600" />
                    Available 30-Minute Slots
                  </Label>
                  {slotsData?.timezone && (
                    <span className="text-xs text-muted-foreground">
                      Timezone: {slotsData.timezone}
                    </span>
                  )}
                </div>

                {slotsLoading ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Loading available slots...
                  </div>
                ) : slotsError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                  >
                    <span>{slotsError}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setSlotsLoading(true);
                        setSlotsError(null);
                        apiFetch<DoctorSlotsResponse>(
                          `/api/slots/doctor/${selectedSpecialist._id}?date=${bookingDate}`,
                        )
                          .then((res) => setSlotsData(res.data ?? null))
                          .catch((err) =>
                            setSlotsError(
                              err instanceof Error ? err.message : 'Unable to load slots.',
                            ),
                          )
                          .finally(() => setSlotsLoading(false));
                      }}
                    >
                      Retry
                    </Button>
                  </div>
                ) : slotsData?.availabilityConfigured === false ? (
                  <p className="rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                    This specialist has not configured their weekly availability schedule yet.
                  </p>
                ) : !slotsData ||
                  (slotsData.slots.length === 0 && (slotsData.bookedSlots?.length ?? 0) === 0) ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    No available 30-minute slots for {bookingDate} (outside working hours,
                    unavailable date, or past time). Try another date.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {[
                      ...slotsData.slots.map((s) => ({ ...s, isBooked: false })),
                      ...(slotsData.bookedSlots ?? []).map((s) => ({ ...s, isBooked: true })),
                    ]
                      .sort(
                        (a, b) =>
                          new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
                      )
                      .map((slot) => {
                        const active = !slot.isBooked && selectedSlot?.startTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={slot.isBooked}
                            onClick={() => {
                              setSelectedSlot(slot);
                              setBookingConflict(null);
                            }}
                            className={cn(
                              'rounded-md border px-2.5 py-2 text-xs font-medium transition-colors',
                              slot.isBooked
                                ? 'cursor-not-allowed border-border/60 bg-muted/50 text-muted-foreground line-through opacity-60'
                                : active
                                  ? 'border-teal-600 bg-teal-600 text-white'
                                  : 'border-border hover:border-teal-600/50 hover:bg-muted',
                            )}
                          >
                            {formatDhakaTime(slot.startTime)} – {formatDhakaTime(slot.endTime)}
                            {slot.isBooked ? ' (Booked)' : ''}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="booking-phone">Contact Phone (optional)</Label>
                <Input
                  id="booking-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. +880 1700-000000"
                  maxLength={30}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="booking-symptoms">Symptoms / Reason for Visit *</Label>
                <textarea
                  id="booking-symptoms"
                  rows={3}
                  value={symptoms}
                  onChange={(e) => {
                    setSymptoms(e.target.value);
                    if (bookingConflict) setBookingConflict(null);
                  }}
                  placeholder="Briefly describe your symptoms or reason for consultation..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="booking-history">Relevant Medical History (optional)</Label>
                <textarea
                  id="booking-history"
                  rows={2}
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                  placeholder="Allergies, ongoing medications, or past conditions (optional)..."
                  maxLength={1000}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {bookingConflict && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{bookingConflict}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">Consultation Fee</p>
                  <p className="text-xl font-bold text-foreground">
                    {formatBDT(selectedSpecialist.consultationFee)}
                  </p>
                  {selectedSlot && (
                    <p className="text-xs text-teal-600">
                      Selected: {formatDhakaDate(selectedSlot.startTime)} ·{' '}
                      {formatDhakaTime(selectedSlot.startTime)} –{' '}
                      {formatDhakaTime(selectedSlot.endTime)} (BST)
                    </p>
                  )}
                </div>

                {!user ? (
                  <Link
                    href="/login"
                    className={cn(
                      buttonVariants({ variant: 'default' }),
                      'bg-teal-600 text-white hover:bg-teal-700',
                    )}
                  >
                    Sign in as Patient to Book
                  </Link>
                ) : user.role !== 'patient' ? (
                  <p className="text-xs text-muted-foreground">
                    Only patient accounts can book appointments.
                  </p>
                ) : (
                  <Button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="bg-teal-600 text-white hover:bg-teal-700"
                  >
                    {bookingSubmitting ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Confirming...
                      </>
                    ) : (
                      'Confirm & Proceed to Payment'
                    )}
                  </Button>
                )}
              </div>
            </form>

            {/* Patient Reviews & Ratings */}
            <div className="mt-6 space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Star className="size-4 fill-amber-500 text-amber-500" />
                  Patient Reviews
                  {reviewsStats.reviewCount > 0 && (
                    <span className="font-normal text-muted-foreground">
                      ({reviewsStats.averageRating.toFixed(1)} · {reviewsStats.reviewCount}{' '}
                      {reviewsStats.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  )}
                </h3>
                {reviewsTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={reviewsPage <= 1 || reviewsLoading}
                      onClick={() => {
                        setReviewsLoading(true);
                        setReviewsPage((p) => Math.max(1, p - 1));
                      }}
                    >
                      Prev
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {reviewsPage}/{reviewsTotalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={reviewsPage >= reviewsTotalPages || reviewsLoading}
                      onClick={() => {
                        setReviewsLoading(true);
                        setReviewsPage((p) => Math.min(reviewsTotalPages, p + 1));
                      }}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>

              {reviewsLoading ? (
                <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Loading reviews...
                </div>
              ) : reviews.length === 0 ? (
                <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                  No patient reviews yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="rounded-lg border bg-muted/20 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{rev.patientName}</span>
                        <span className="flex items-center gap-1 text-amber-600">
                          <Star className="size-3 fill-amber-500 text-amber-500" />
                          {rev.rating}/5 · {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
