'use client';

import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DaySchedule, DoctorAvailability } from '@/types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// Display Saturday through Friday while preserving JS getDay() dayOfWeek indices (0=Sun..6=Sat)
const DISPLAY_DAY_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function createDefaultSchedule(): DaySchedule[] {
  return DISPLAY_DAY_ORDER.map((dayOfWeek) => ({
    dayOfWeek,
    isWorking: false,
    startTime: '09:00',
    endTime: '17:00',
    breaks: [],
  }));
}

function normalizeSchedule(raw?: DaySchedule[]): DaySchedule[] {
  const byDay = new Map<number, DaySchedule>();
  for (const d of raw ?? []) {
    byDay.set(d.dayOfWeek, {
      dayOfWeek: d.dayOfWeek,
      isWorking: Boolean(d.isWorking),
      startTime: d.startTime || '09:00',
      endTime: d.endTime || '17:00',
      breaks: (d.breaks ?? []).map((b) => ({
        startTime: b.startTime,
        endTime: b.endTime,
      })),
    });
  }

  return DISPLAY_DAY_ORDER.map((dayOfWeek) => {
    const existing = byDay.get(dayOfWeek);
    if (existing) return existing;
    return {
      dayOfWeek,
      isWorking: false,
      startTime: '09:00',
      endTime: '17:00',
      breaks: [],
    };
  });
}

function validateScheduleClient(
  weeklySchedule: DaySchedule[],
): Record<number, string> {
  const errors: Record<number, string> = {};

  for (const day of weeklySchedule) {
    if (!day.isWorking) continue;

    const workStart = timeToMinutes(day.startTime);
    const workEnd = timeToMinutes(day.endTime);

    if (Number.isNaN(workStart) || Number.isNaN(workEnd) || workStart >= workEnd) {
      errors[day.dayOfWeek] = 'Start time must be earlier than end time.';
      continue;
    }

    if (workEnd - workStart < 30) {
      errors[day.dayOfWeek] = 'Working hours must be at least 30 minutes.';
      continue;
    }

    const sortedBreaks = [...day.breaks].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
    );

    for (let i = 0; i < sortedBreaks.length; i += 1) {
      const brk = sortedBreaks[i];
      const bStart = timeToMinutes(brk.startTime);
      const bEnd = timeToMinutes(brk.endTime);

      if (Number.isNaN(bStart) || Number.isNaN(bEnd) || bStart >= bEnd) {
        errors[day.dayOfWeek] = 'Break start time must be earlier than break end time.';
        break;
      }

      if (bStart < workStart || bEnd > workEnd) {
        errors[day.dayOfWeek] = 'Breaks must fall within daily working hours.';
        break;
      }

      if (i > 0 && bStart < timeToMinutes(sortedBreaks[i - 1].endTime)) {
        errors[day.dayOfWeek] = 'Breaks on the same day must not overlap.';
        break;
      }
    }
  }

  return errors;
}

function countDaySlots(day: DaySchedule): number {
  if (!day.isWorking) return 0;
  const workStart = timeToMinutes(day.startTime);
  const workEnd = timeToMinutes(day.endTime);
  if (Number.isNaN(workStart) || Number.isNaN(workEnd) || workEnd - workStart < 30) return 0;

  let count = 0;
  for (let m = workStart; m + 30 <= workEnd; m += 30) {
    const slotEnd = m + 30;
    const hitsBreak = day.breaks.some((brk) => {
      const bStart = timeToMinutes(brk.startTime);
      const bEnd = timeToMinutes(brk.endTime);
      return m < bEnd && slotEnd > bStart;
    });
    if (!hitsBreak) count += 1;
  }
  return count;
}

export default function OperatorAvailabilityPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [timezone, setTimezone] = useState('Asia/Dhaka');
  const [weeklySchedule, setWeeklySchedule] = useState<DaySchedule[]>(createDefaultSchedule);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [newUnavailableDate, setNewUnavailableDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedSchedule, setHasSavedSchedule] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [profileMissing, setProfileMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user || user.role !== 'operator') {
      return;
    }

    let active = true;
    apiFetch<DoctorAvailability | null>('/api/availability/me')
      .then((res) => {
        if (!active) return;
        if (res.data) {
          setTimezone(res.data.timezone);
          setWeeklySchedule(normalizeSchedule(res.data.weeklySchedule));
          setUnavailableDates(res.data.unavailableDates ?? []);
          setHasSavedSchedule(true);
          setLastUpdatedAt(res.data.updatedAt ?? null);
        } else {
          setHasSavedSchedule(false);
        }
        setError(null);
        setProfileMissing(false);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Unable to load availability.';
        if (msg.toLowerCase().includes('doctor profile')) {
          setProfileMissing(true);
        }
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const dayValidationErrors = useMemo(
    () => validateScheduleClient(weeklySchedule),
    [weeklySchedule],
  );

  const weeklySummary = useMemo(() => {
    let workingDays = 0;
    let totalSlots = 0;
    for (const day of weeklySchedule) {
      if (day.isWorking) {
        workingDays += 1;
        totalSlots += countDaySlots(day);
      }
    }
    return { workingDays, totalSlots };
  }, [weeklySchedule]);

  const updateDay = (dayOfWeek: number, patch: Partial<DaySchedule>) => {
    setSaveSuccess(null);
    setError(null);
    setWeeklySchedule((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)),
    );
  };

  const addBreak = (dayOfWeek: number) => {
    setSaveSuccess(null);
    setError(null);
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dayOfWeek || d.breaks.length >= 5) return d;
        const workStart = timeToMinutes(d.startTime);
        const workEnd = timeToMinutes(d.endTime);
        const defaultStart = workStart <= 780 && workEnd >= 840 ? '13:00' : d.startTime;
        const defaultEnd =
          workStart <= 780 && workEnd >= 840
            ? '14:00'
            : `${String(Math.min(23, Math.floor((workStart + 30) / 60))).padStart(2, '0')}:${String((workStart + 30) % 60).padStart(2, '0')}`;
        return {
          ...d,
          breaks: [...d.breaks, { startTime: defaultStart, endTime: defaultEnd }],
        };
      }),
    );
  };

  const updateBreak = (
    dayOfWeek: number,
    breakIndex: number,
    patch: { startTime?: string; endTime?: string },
  ) => {
    setSaveSuccess(null);
    setError(null);
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d;
        return {
          ...d,
          breaks: d.breaks.map((b, idx) => (idx === breakIndex ? { ...b, ...patch } : b)),
        };
      }),
    );
  };

  const removeBreak = (dayOfWeek: number, breakIndex: number) => {
    setSaveSuccess(null);
    setError(null);
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d;
        return {
          ...d,
          breaks: d.breaks.filter((_, idx) => idx !== breakIndex),
        };
      }),
    );
  };

  const addUnavailableDate = () => {
    if (!newUnavailableDate) return;
    if (unavailableDates.includes(newUnavailableDate)) {
      toast.info('That date is already marked unavailable.');
      return;
    }
    setSaveSuccess(null);
    setError(null);
    setUnavailableDates((prev) => [...prev, newUnavailableDate].sort());
    setNewUnavailableDate('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveSuccess(null);

    if (Object.keys(dayValidationErrors).length > 0) {
      const firstErr = Object.values(dayValidationErrors)[0];
      setError(firstErr);
      toast.error(firstErr);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const sanitizedSchedule = weeklySchedule.map((day) => ({
        dayOfWeek: day.dayOfWeek,
        isWorking: day.isWorking,
        startTime: day.startTime,
        endTime: day.endTime,
        breaks: day.isWorking
          ? day.breaks.map((b) => ({ startTime: b.startTime, endTime: b.endTime }))
          : [],
      }));

      const res = await apiFetch<DoctorAvailability>('/api/availability/me', {
        method: 'PUT',
        body: JSON.stringify({
          timezone,
          weeklySchedule: sanitizedSchedule,
          unavailableDates,
        }),
      });

      if (res.data) {
        setTimezone(res.data.timezone);
        setWeeklySchedule(normalizeSchedule(res.data.weeklySchedule));
        setUnavailableDates(res.data.unavailableDates ?? []);
        setHasSavedSchedule(true);
        setLastUpdatedAt(res.data.updatedAt ?? null);
      }
      setSaveSuccess('Availability schedule saved. Patients can now book 30-minute slots.');
      toast.success('Availability schedule saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save availability.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell
      requiredRole="operator"
      title="Manage Weekly Availability"
      description="Configure working days, daily hours, breaks, and unavailable dates for automatic 30-minute slots."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={hasSavedSchedule ? 'secondary' : 'outline'}>
            {hasSavedSchedule ? 'Schedule Configured' : 'Not Saved Yet'}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {weeklySummary.workingDays} working {weeklySummary.workingDays === 1 ? 'day' : 'days'} ·{' '}
            {weeklySummary.totalSlots} weekly 30-min slots
          </span>
          {lastUpdatedAt && (
            <span className="text-xs text-muted-foreground">
              · Updated {new Date(lastUpdatedAt).toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Link href="/operator/dashboard" className={cn(buttonVariants({ variant: 'outline' }))}>
            Back to Dashboard
          </Link>
          <Link href="/operator/queue" className={cn(buttonVariants({ variant: 'outline' }))}>
            View Patient Queue
          </Link>
        </div>
      </div>

      {/* Automatic slot generation note */}
      <div className="flex items-start gap-2.5 rounded-xl border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-teal-600" />
        <span>
          30-minute appointment slots are generated automatically from your weekly working hours
          (excluding configured breaks, unavailable dates, past times, and already-booked slots).
          Existing pending or confirmed appointments cannot be overwritten by schedule edits.
        </span>
      </div>

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
      ) : profileMissing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Complete Your Specialist Profile First</CardTitle>
            <CardDescription>
              {error ?? 'Create your doctor profile before configuring availability.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/operator/dashboard"
              className={cn(
                buttonVariants({ variant: 'default' }),
                'bg-teal-600 text-white hover:bg-teal-700',
              )}
            >
              Go to Specialist Profile
            </Link>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {saveSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>{saveSuccess}</span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="size-5 text-teal-600" />
                Schedule Timezone
              </CardTitle>
              <CardDescription>
                Working hours are interpreted in this timezone and converted to UTC slots.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <select
                aria-label="Schedule Timezone"
                value={timezone}
                onChange={(e) => {
                  setTimezone(e.target.value);
                  setSaveSuccess(null);
                }}
                className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Asia/Dhaka">Asia/Dhaka (UTC+06:00)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
              </select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Weekly Working Hours</CardTitle>
              <CardDescription>
                Toggle Working Day or Off Day independently for all seven days (Saturday–Friday),
                set start/end times, and configure optional break windows.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {weeklySchedule.map((day) => {
                const dayErr = dayValidationErrors[day.dayOfWeek];
                const daySlots = countDaySlots(day);
                return (
                  <div
                    key={day.dayOfWeek}
                    className={cn(
                      'space-y-3 rounded-lg border p-4',
                      dayErr && 'border-destructive/50 bg-destructive/5',
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <label className="flex items-center gap-2.5 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={day.isWorking}
                          onChange={(e) =>
                            updateDay(day.dayOfWeek, { isWorking: e.target.checked })
                          }
                          className="size-4 accent-teal-600"
                        />
                        <span className="w-24">{DAY_NAMES[day.dayOfWeek]}</span>
                        {day.isWorking && !dayErr && (
                          <Badge variant="outline" className="text-[10px]">
                            {daySlots} slots
                          </Badge>
                        )}
                      </label>

                      {day.isWorking ? (
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <div className="flex items-center gap-1.5">
                            <Label
                              htmlFor={`start-${day.dayOfWeek}`}
                              className="text-xs text-muted-foreground"
                            >
                              Start
                            </Label>
                            <Input
                              id={`start-${day.dayOfWeek}`}
                              type="time"
                              value={day.startTime}
                              onChange={(e) =>
                                updateDay(day.dayOfWeek, { startTime: e.target.value })
                              }
                              className="h-8 w-32"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Label
                              htmlFor={`end-${day.dayOfWeek}`}
                              className="text-xs text-muted-foreground"
                            >
                              End
                            </Label>
                            <Input
                              id={`end-${day.dayOfWeek}`}
                              type="time"
                              value={day.endTime}
                              onChange={(e) =>
                                updateDay(day.dayOfWeek, { endTime: e.target.value })
                              }
                              className="h-8 w-32"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={day.breaks.length >= 5}
                            onClick={() => addBreak(day.dayOfWeek)}
                          >
                            <Plus className="mr-1 size-3" />
                            Add Break
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Off Day (no slots)</span>
                      )}
                    </div>

                    {day.isWorking && day.breaks.length > 0 && (
                      <div className="space-y-2 border-t pt-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          Breaks (excluded from slots)
                        </p>
                        <div className="flex flex-col gap-2">
                          {day.breaks.map((brk, idx) => (
                            <div
                              key={`${day.dayOfWeek}-brk-${idx}`}
                              className="flex flex-wrap items-center gap-2 text-xs"
                            >
                              <Label className="text-xs text-muted-foreground">Break Start</Label>
                              <Input
                                type="time"
                                value={brk.startTime}
                                onChange={(e) =>
                                  updateBreak(day.dayOfWeek, idx, { startTime: e.target.value })
                                }
                                className="h-8 w-32"
                              />
                              <Label className="text-xs text-muted-foreground">Break End</Label>
                              <Input
                                type="time"
                                value={brk.endTime}
                                onChange={(e) =>
                                  updateBreak(day.dayOfWeek, idx, { endTime: e.target.value })
                                }
                                className="h-8 w-32"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() => removeBreak(day.dayOfWeek, idx)}
                                aria-label={`Remove break ${idx + 1} on ${DAY_NAMES[day.dayOfWeek]}`}
                              >
                                <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {dayErr && <p className="text-xs text-destructive">{dayErr}</p>}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CalendarOff className="size-5 text-teal-600" />
                Unavailable Dates
              </CardTitle>
              <CardDescription>
                Exclude specific dates (holidays or leave) from 30-minute slot generation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  value={newUnavailableDate}
                  onChange={(e) => setNewUnavailableDate(e.target.value)}
                  className="w-48"
                  aria-label="Unavailable date"
                />
                <Button type="button" variant="outline" size="sm" onClick={addUnavailableDate}>
                  <Plus className="mr-1.5 size-4" />
                  Add Date
                </Button>
              </div>
              {unavailableDates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {unavailableDates.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-muted px-3 py-1 text-xs"
                    >
                      {d}
                      <button
                        type="button"
                        onClick={() => {
                          setSaveSuccess(null);
                          setUnavailableDates((prev) => prev.filter((item) => item !== d));
                        }}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${d}`}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isSaving || Object.keys(dayValidationErrors).length > 0}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 size-4" />
                  Save Availability
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
