'use client';

import { AlertCircle, Clock, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DaySchedule, DoctorAvailability } from '@/types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function createDefaultSchedule(): DaySchedule[] {
  return DAY_NAMES.map((_, dayOfWeek) => ({
    dayOfWeek,
    isWorking: dayOfWeek >= 1 && dayOfWeek <= 5,
    startTime: '09:00',
    endTime: '17:00',
    breaks: [{ startTime: '13:00', endTime: '14:00' }],
  }));
}

export default function OperatorAvailabilityPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [timezone, setTimezone] = useState('Asia/Dhaka');
  const [weeklySchedule, setWeeklySchedule] = useState<DaySchedule[]>(createDefaultSchedule);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [newUnavailableDate, setNewUnavailableDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user || user.role !== 'operator') {
      return;
    }

    let active = true;
    apiFetch<DoctorAvailability | null>('/api/availability/me')
      .then((res) => {
        if (!active || !res.data) return;
        setTimezone(res.data.timezone);
        setWeeklySchedule(res.data.weeklySchedule);
        setUnavailableDates(res.data.unavailableDates ?? []);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load availability.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const updateDay = (dayOfWeek: number, patch: Partial<DaySchedule>) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)),
    );
  };

  const addUnavailableDate = () => {
    if (!newUnavailableDate) return;
    if (unavailableDates.includes(newUnavailableDate)) return;
    setUnavailableDates((prev) => [...prev, newUnavailableDate].sort());
    setNewUnavailableDate('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await apiFetch<DoctorAvailability>('/api/availability/me', {
        method: 'PUT',
        body: JSON.stringify({
          timezone,
          weeklySchedule,
          unavailableDates,
        }),
      });
      toast.success('Availability schedule saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save availability.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
        Checking session...
      </div>
    );
  }

  if (!user || user.role !== 'operator') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Doctor Availability</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in with a doctor/operator account to manage consultation availability.
        </p>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: 'default' }),
            'mt-4 bg-teal-600 text-white hover:bg-teal-700',
          )}
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manage Weekly Availability</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure working days, daily hours, breaks, and unavailable dates. All appointment
            slots are generated in fixed 30-minute intervals.
          </p>
        </div>
        <Link href="/operator/queue" className={cn(buttonVariants({ variant: 'outline' }))}>
          View Patient Queue
        </Link>
      </div>

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="size-5 text-teal-600" />
                Schedule Timezone
              </CardTitle>
              <CardDescription>
                Working hours are interpreted in this timezone and stored as UTC slots.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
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
            </CardHeader>
            <CardContent className="space-y-4">
              {weeklySchedule.map((day) => (
                <div
                  key={day.dayOfWeek}
                  className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <label className="flex items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={day.isWorking}
                      onChange={(e) => updateDay(day.dayOfWeek, { isWorking: e.target.checked })}
                      className="size-4 accent-teal-600"
                    />
                    <span className="w-24">{DAY_NAMES[day.dayOfWeek]}</span>
                  </label>

                  {day.isWorking ? (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs text-muted-foreground">Start</Label>
                        <Input
                          type="time"
                          value={day.startTime}
                          onChange={(e) =>
                            updateDay(day.dayOfWeek, { startTime: e.target.value })
                          }
                          className="h-8 w-32"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs text-muted-foreground">End</Label>
                        <Input
                          type="time"
                          value={day.endTime}
                          onChange={(e) =>
                            updateDay(day.dayOfWeek, { endTime: e.target.value })
                          }
                          className="h-8 w-32"
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Day off</span>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Unavailable Dates</CardTitle>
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
                        onClick={() =>
                          setUnavailableDates((prev) => prev.filter((item) => item !== d))
                        }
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
              disabled={isSaving}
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
    </div>
  );
}
