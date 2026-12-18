'use client';

import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  Loader2,
  Save,
  Star,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileImageUploader } from '@/components/shared/ProfileImageUploader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import { formatDhakaDateTime, getDhakaDateStr } from '@/lib/date';
import { cn } from '@/lib/utils';
import type {
  Appointment,
  ConsultationType,
  Department,
  DoctorProfile,
  OperatorAnalytics,
} from '@/types';

export default function OperatorDashboardPage() {
  const { user: authUser, refetch: refetchSession } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [todayStr, setTodayStr] = useState('');

  // Doctor profile form state
  const [fullName, setFullName] = useState('');
  const [departmentSlug, setDepartmentSlug] = useState('cardiology');
  const [specialty, setSpecialty] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [consultationFee, setConsultationFee] = useState('50');
  const [location, setLocation] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [bio, setBio] = useState('');
  const [consultationType, setConsultationType] = useState<Exclude<ConsultationType, never>>('both');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Appointment[]>('/api/appointments/operator/queue'),
      apiFetch<Department[]>('/api/departments'),
      apiFetch<DoctorProfile>('/api/doctors/me').catch(() => null),
      apiFetch<OperatorAnalytics>('/api/analytics/operator').catch(() => null),
    ])
      .then(([queueRes, deptRes, docRes, analyticsRes]) => {
        if (!active) return;
        setTodayStr(getDhakaDateStr());
        setAppointments(queueRes.data ?? []);
        setDepartments(deptRes.data ?? []);
        setAnalytics(analyticsRes?.data ?? null);
        if (docRes?.data) {
          const d = docRes.data;
          setDoctorProfile(d);
          setFullName(d.fullName);
          setDepartmentSlug(d.departmentSlug);
          setSpecialty(d.specialty);
          setQualifications(d.qualifications);
          setExperienceYears(String(d.experienceYears));
          setRegistrationNumber(d.registrationNumber);
          setConsultationFee(String(d.consultationFee));
          setLocation(d.location);
          setClinicName(d.clinicName);
          setBio(d.bio);
          setConsultationType(d.consultationType);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const todayCount = todayStr
      ? appointments.filter(
          (a) =>
            getDhakaDateStr(a.slotStart) === todayStr &&
            (a.status === 'pending' || a.status === 'confirmed'),
        ).length
      : 0;
    const pending = appointments.filter((a) => a.status === 'pending').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    return { todayCount, pending, confirmed, completed };
  }, [appointments, todayStr]);

  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'pending' || a.status === 'confirmed')
        .slice(0, 5),
    [appointments],
  );

  const maxMonthlyCount = useMemo(() => {
    if (!analytics || analytics.monthlyAppointments.length === 0) return 1;
    return Math.max(
      1,
      ...analytics.monthlyAppointments.map((m) => m.totalAppointments),
    );
  }, [analytics]);

  const handleSaveDoctorProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await apiFetch<DoctorProfile>('/api/doctors/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          ...(doctorProfile?.profileImage ? { profileImage: doctorProfile.profileImage } : {}),
          departmentSlug,
          specialty,
          qualifications,
          experienceYears: Number(experienceYears),
          registrationNumber,
          consultationFee: Number(consultationFee),
          location,
          clinicName,
          bio,
          languages: ['English'],
          consultationType,
          isActive: true,
        }),
      });
      if (res.data) {
        setDoctorProfile(res.data);
      }
      toast.success('Specialist profile saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save specialist profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <DashboardShell
      requiredRole="operator"
      title="Doctor / Operator Dashboard"
      description="Manage your specialist profile, today's queue, and consultation schedules."
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Today&apos;s Active
                </CardTitle>
                <CalendarClock className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.todayCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending Review
                </CardTitle>
                <Clock className="size-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Confirmed
                </CardTitle>
                <CheckCircle2 className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.confirmed}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Completed
                </CardTitle>
                <Stethoscope className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </CardContent>
            </Card>
          </div>

          {/* Revenue, Rating & Monthly Appointment Volume Analytics */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Paid Revenue
                  </CardTitle>
                  <DollarSign className="size-4 text-emerald-600" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {analytics ? `$${analytics.totalRevenue.toLocaleString()}` : '$0'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    From {analytics?.paidPayments ?? 0} verified paid consultation(s)
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Average Patient Rating
                  </CardTitle>
                  <Star className="size-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {analytics && analytics.reviewCount > 0
                      ? analytics.averageRating.toFixed(1)
                      : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {analytics?.reviewCount ?? 0} patient review(s)
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="size-5 text-teal-600" />
                  Monthly Appointment Volume
                </CardTitle>
                <CardDescription>
                  Aggregated monthly bookings for your specialist profile
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!analytics ? (
                  <p className="text-sm text-muted-foreground">
                    Complete your specialist profile below to enable analytics.
                  </p>
                ) : analytics.monthlyAppointments.length === 0 ? (
                  <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                    No appointment volume recorded yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {analytics.monthlyAppointments.map((item) => {
                      const pct = Math.round(
                        (item.totalAppointments / maxMonthlyCount) * 100,
                      );
                      return (
                        <div key={item.month} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground">{item.month}</span>
                            <span className="text-muted-foreground">
                              {item.totalAppointments} total · {item.completedAppointments}{' '}
                              completed · {item.cancelledAppointments} cancelled
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-teal-600 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Queue Preview */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Upcoming Patient Queue</CardTitle>
                <CardDescription>
                  Pending and confirmed 30-minute consultations
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/operator/availability"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Manage Availability
                </Link>
                <Link
                  href="/operator/queue"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'bg-teal-600 text-white hover:bg-teal-700',
                  )}
                >
                  Open Full Queue
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No upcoming appointments in your queue.
                </p>
              ) : (
                upcomingAppointments.map((appt) => (
                  <div
                    key={appt._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">{appt.patientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDhakaDateTime(appt.slotStart)} · {appt.consultationType} ·{' '}
                        {appt.symptoms}
                      </p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {appt.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Specialist Profile Form */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Specialist Profile & Credentials</CardTitle>
                <CardDescription>
                  Submit your credentials for admin verification before accepting public bookings.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="capitalize"
              >
                Verification: {doctorProfile?.verificationStatus ?? 'Not created'}
              </Badge>
            </CardHeader>
            <CardContent>
              <ProfileImageUploader
                currentImageUrl={doctorProfile?.profileImage ?? authUser?.image}
                displayName={fullName || authUser?.name || 'Specialist'}
                onUploaded={async (imageUrl) => {
                  setDoctorProfile((prev) =>
                    prev ? { ...prev, profileImage: imageUrl } : prev,
                  );
                  await refetchSession();
                }}
              />
              <form onSubmit={handleSaveDoctorProfile} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="doc-name">Full Name</Label>
                  <Input
                    id="doc-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-dept">Department</Label>
                  <select
                    id="doc-dept"
                    value={departmentSlug}
                    onChange={(e) => setDepartmentSlug(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-spec">Specialty Title</Label>
                  <Input
                    id="doc-spec"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="e.g., Interventional Cardiology"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-qual">Qualifications</Label>
                  <Input
                    id="doc-qual"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="MBBS, MD"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-reg">Registration / License Number</Label>
                  <Input
                    id="doc-reg"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="doc-exp">Experience (yrs)</Label>
                    <Input
                      id="doc-exp"
                      type="number"
                      min={0}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="doc-fee">Fee ($)</Label>
                    <Input
                      id="doc-fee"
                      type="number"
                      min={0}
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-loc">City / Location</Label>
                  <Input
                    id="doc-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-clinic">Clinic / Hospital Name</Label>
                  <Input
                    id="doc-clinic"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="doc-mode">Consultation Mode</Label>
                  <select
                    id="doc-mode"
                    value={consultationType}
                    onChange={(e) => setConsultationType(e.target.value as ConsultationType)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="both">Online & In-Person</option>
                    <option value="online">Online Only</option>
                    <option value="in-person">In-Person Only</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="doc-bio">Professional Bio</Label>
                  <textarea
                    id="doc-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    disabled={isSavingProfile}
                    className="bg-teal-600 text-white hover:bg-teal-700"
                  >
                    {isSavingProfile ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 size-4" />
                    )}
                    Save Specialist Profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </DashboardShell>
  );
}
