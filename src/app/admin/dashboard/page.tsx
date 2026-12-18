'use client';

import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminList } from '@/hooks/useAdminList';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import type {
  AdminAnalytics,
  AdminUserRecord,
  Appointment,
  Department,
  DoctorProfile,
} from '@/types';

const PAGE_SIZE = 10;

function SectionError({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function SectionLoading({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/20 p-6 text-xs text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      {message}
    </div>
  );
}

function SectionEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [analyticsLoadedTick, setAnalyticsLoadedTick] = useState<number | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [analyticsRefreshTick, setAnalyticsRefreshTick] = useState(0);
  const [doctorRefreshTick, setDoctorRefreshTick] = useState(0);
  const [deptRefreshTick, setDeptRefreshTick] = useState(0);
  const [apptRefreshTick, setApptRefreshTick] = useState(0);
  const analyticsLoading = analyticsLoadedTick !== analyticsRefreshTick;

  // Doctor filters
  const [doctorPage, setDoctorPage] = useState(1);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [doctorSpecialty, setDoctorSpecialty] = useState('');
  const [doctorDepartment, setDoctorDepartment] = useState('');
  const [doctorVerification, setDoctorVerification] = useState('');
  const [doctorMode, setDoctorMode] = useState('');
  const [doctorActive, setDoctorActive] = useState('');
  const debouncedDoctorSearch = useDebouncedValue(doctorSearch);
  const debouncedDoctorSpecialty = useDebouncedValue(doctorSpecialty);
  const debouncedDoctorDepartment = useDebouncedValue(doctorDepartment);

  // Department filters
  const [deptPage, setDeptPage] = useState(1);
  const [deptSearch, setDeptSearch] = useState('');
  const [deptStatusFilter, setDeptStatusFilter] = useState('');
  const debouncedDeptSearch = useDebouncedValue(deptSearch);

  // Appointment filters
  const [apptPage, setApptPage] = useState(1);
  const [apptPatientSearch, setApptPatientSearch] = useState('');
  const [apptDoctorSearch, setApptDoctorSearch] = useState('');
  const [apptStatus, setApptStatus] = useState('');
  const [apptPaymentStatus, setApptPaymentStatus] = useState('');
  const [apptFrom, setApptFrom] = useState('');
  const [apptTo, setApptTo] = useState('');
  const [apptSort, setApptSort] = useState('createdAt-desc');
  const debouncedApptPatientSearch = useDebouncedValue(apptPatientSearch);
  const debouncedApptDoctorSearch = useDebouncedValue(apptDoctorSearch);

  // User filters
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userEmailVerified, setUserEmailVerified] = useState('');
  const [userVerificationStatus, setUserVerificationStatus] = useState('');
  const debouncedUserSearch = useDebouncedValue(userSearch);

  // New department form
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [creatingDept, setCreatingDept] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    apiFetch<AdminAnalytics>('/api/analytics/admin', { signal: controller.signal })
      .then((res) => {
        if (!active) return;
        setAnalytics(res.data ?? null);
        setAnalyticsError(null);
        setAnalyticsLoadedTick(analyticsRefreshTick);
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        setAnalyticsError(
          err instanceof Error ? err.message : 'Unable to load admin analytics.',
        );
        setAnalyticsLoadedTick(analyticsRefreshTick);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [analyticsRefreshTick]);

  const doctorsQuery = useMemo(
    () => ({
      page: doctorPage,
      limit: PAGE_SIZE,
      search: debouncedDoctorSearch.trim() || undefined,
      specialty: debouncedDoctorSpecialty.trim() || undefined,
      department: debouncedDoctorDepartment.trim() || undefined,
      verificationStatus: doctorVerification || undefined,
      consultationType: doctorMode || undefined,
      isActive: doctorActive || undefined,
    }),
    [
      doctorPage,
      debouncedDoctorSearch,
      debouncedDoctorSpecialty,
      debouncedDoctorDepartment,
      doctorVerification,
      doctorMode,
      doctorActive,
    ],
  );

  const {
    items: doctors,
    pagination: doctorsPagination,
    isLoading: doctorsLoading,
    error: doctorsError,
  } = useAdminList<DoctorProfile>('/api/admin/doctors', doctorsQuery, doctorRefreshTick);

  const departmentsQuery = useMemo(
    () => ({
      page: deptPage,
      limit: PAGE_SIZE,
      search: debouncedDeptSearch.trim() || undefined,
      isActive: deptStatusFilter || undefined,
    }),
    [deptPage, debouncedDeptSearch, deptStatusFilter],
  );

  const {
    items: departments,
    pagination: departmentsPagination,
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useAdminList<Department>('/api/admin/departments', departmentsQuery, deptRefreshTick);

  const appointmentsQuery = useMemo(() => {
    const [sortBy, sortOrder] = apptSort.split('-') as [
      'createdAt' | 'slotStart',
      'asc' | 'desc',
    ];
    return {
      page: apptPage,
      limit: PAGE_SIZE,
      patient: debouncedApptPatientSearch.trim() || undefined,
      doctor: debouncedApptDoctorSearch.trim() || undefined,
      status: apptStatus || undefined,
      paymentStatus: apptPaymentStatus || undefined,
      from: apptFrom || undefined,
      to: apptTo || undefined,
      sortBy,
      sortOrder,
    };
  }, [
    apptPage,
    debouncedApptPatientSearch,
    debouncedApptDoctorSearch,
    apptStatus,
    apptPaymentStatus,
    apptFrom,
    apptTo,
    apptSort,
  ]);

  const {
    items: appointments,
    pagination: appointmentsPagination,
    isLoading: appointmentsLoading,
    error: appointmentsError,
  } = useAdminList<Appointment>('/api/admin/appointments', appointmentsQuery, apptRefreshTick);

  const usersQuery = useMemo(
    () => ({
      page: userPage,
      limit: PAGE_SIZE,
      search: debouncedUserSearch.trim() || undefined,
      role: userRole || undefined,
      emailVerified: userEmailVerified || undefined,
      verificationStatus: userVerificationStatus || undefined,
    }),
    [userPage, debouncedUserSearch, userRole, userEmailVerified, userVerificationStatus],
  );

  const {
    items: users,
    pagination: usersPagination,
    isLoading: usersLoading,
    error: usersError,
  } = useAdminList<AdminUserRecord>('/api/users/admin/list', usersQuery);

  const maxMonthlyRevenue = useMemo(() => {
    if (!analytics || analytics.financial.monthlyRevenue.length === 0) return 1;
    return Math.max(1, ...analytics.financial.monthlyRevenue.map((item) => item.revenue));
  }, [analytics]);

  const hasDoctorFilters = Boolean(
    doctorSearch.trim() ||
      doctorSpecialty.trim() ||
      doctorDepartment.trim() ||
      doctorVerification ||
      doctorMode ||
      doctorActive,
  );

  const hasDepartmentFilters = Boolean(deptSearch.trim() || deptStatusFilter);

  const hasAppointmentFilters = Boolean(
    apptPatientSearch.trim() ||
      apptDoctorSearch.trim() ||
      apptStatus ||
      apptPaymentStatus ||
      apptFrom ||
      apptTo,
  );

  const hasUserFilters = Boolean(
    userSearch.trim() || userRole || userEmailVerified || userVerificationStatus,
  );

  const handleVerifyDoctor = async (
    doctorId: string,
    verificationStatus: 'verified' | 'rejected',
  ) => {
    try {
      await apiFetch(`/api/admin/doctors/${doctorId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      toast.success(`Doctor ${verificationStatus}.`);
      if (doctors.length === 1 && doctorPage > 1) {
        setDoctorPage((p) => p - 1);
      }
      setDoctorRefreshTick((t) => t + 1);
      setAnalyticsRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification update failed.');
    }
  };

  const handleCreateDepartment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreatingDept(true);
    try {
      await apiFetch('/api/admin/departments', {
        method: 'POST',
        body: JSON.stringify({
          name: deptName,
          description: deptDesc,
          iconName: 'stethoscope',
          isActive: true,
        }),
      });
      toast.success('Department created.');
      setDeptName('');
      setDeptDesc('');
      setDeptPage(1);
      setDeptRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create department.');
    } finally {
      setCreatingDept(false);
    }
  };

  const handleToggleDepartment = async (dept: Department) => {
    try {
      await apiFetch(`/api/admin/departments/${dept._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !dept.isActive }),
      });
      toast.success(`Department ${dept.isActive ? 'deactivated' : 'activated'}.`);
      if (departments.length === 1 && deptPage > 1) {
        setDeptPage((p) => p - 1);
      }
      setDeptRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update department.');
    }
  };

  const handleCancelAppointment = async (apptId: string) => {
    try {
      await apiFetch(`/api/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      toast.success('Appointment cancelled by admin.');
      if (appointments.length === 1 && apptPage > 1) {
        setApptPage((p) => p - 1);
      }
      setApptRefreshTick((t) => t + 1);
      setAnalyticsRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update appointment.');
    }
  };

  return (
    <DashboardShell
      requiredRole="admin"
      title="Administrator Console"
      description="Verify specialist credentials, manage medical departments, and oversee platform bookings."
    >
      {/* Admin Analytics Overview */}
      {analyticsError && <SectionError message={analyticsError} />}
      {analyticsLoading && !analytics ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      ) : analytics ? (
        <>
          {/* Financial Overview */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Collected Consultation Payments
                </CardTitle>
                <CreditCard className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatBDT(analytics.financial.totalCollected)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Successfully paid consultations only. Not a bank payout or profit figure.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Successful Payments
                </CardTitle>
                <CheckCircle2 className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{analytics.financial.successfulPayments}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Completed consultation payments
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Monthly Collected Revenue
                </CardTitle>
                <CalendarClock className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatBDT(analytics.financial.currentMonthCollected)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {analytics.financial.currentMonth} (Asia/Dhaka)
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Revenue History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="size-5 text-emerald-600" />
                Monthly Revenue History
              </CardTitle>
              <CardDescription>
                Collected consultation payments grouped by month (Asia/Dhaka)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.financial.monthlyRevenue.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                  No collected consultation payments recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.financial.monthlyRevenue.map((item) => {
                    const pct = Math.round((item.revenue / maxMonthlyRevenue) * 100);
                    return (
                      <div key={item.month} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{item.month}</span>
                          <span className="text-muted-foreground">
                            {formatBDT(item.revenue)} · {item.paidPayments} successful payment(s)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all"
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

          {/* Appointments, Doctors & Patients Overview */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CalendarClock className="size-5 text-teal-600" />
                  Appointment Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Total Appointments</p>
                  <p className="text-xl font-bold">{analytics.appointments.total}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pending</p>
                  <p className="text-xl font-bold">{analytics.appointments.pending}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Confirmed</p>
                  <p className="text-xl font-bold">{analytics.appointments.confirmed}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="text-xl font-bold">{analytics.appointments.completed}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cancelled</p>
                  <p className="text-xl font-bold">{analytics.appointments.cancelled}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rejected</p>
                  <p className="text-xl font-bold">{analytics.appointments.rejected}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShieldCheck className="size-5 text-teal-600" />
                  Doctor Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Registered Doctors</p>
                  <p className="text-xl font-bold">{analytics.doctors.total}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Verified</p>
                  <p className="text-xl font-bold">{analytics.doctors.verified}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pending Verification</p>
                  <p className="text-xl font-bold">{analytics.doctors.pending}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rejected</p>
                  <p className="text-xl font-bold">{analytics.doctors.rejected}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="size-5 text-teal-600" />
                  Patient Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">Total Registered Patients</p>
                <p className="text-3xl font-bold">{analytics.patients.total}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Registered patient accounts on MediBridge.
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      ) : !analyticsError ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
          No analytics data available.
        </div>
      ) : null}

      {/* Doctor Verification */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Doctor Verification Management</CardTitle>
              <CardDescription>
                Approve or reject specialist applications before they appear in public search.
              </CardDescription>
            </div>
            <Badge variant="outline">{doctorsPagination?.total ?? 0} total</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-search">Search Doctor Name</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="adm-doc-search"
                  value={doctorSearch}
                  onChange={(e) => {
                    setDoctorSearch(e.target.value);
                    setDoctorPage(1);
                  }}
                  placeholder="e.g. Dr. Rahman"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-specialty">Specialty</Label>
              <Input
                id="adm-doc-specialty"
                value={doctorSpecialty}
                onChange={(e) => {
                  setDoctorSpecialty(e.target.value);
                  setDoctorPage(1);
                }}
                placeholder="e.g. Cardiology"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-dept">Department</Label>
              <Input
                id="adm-doc-dept"
                value={doctorDepartment}
                onChange={(e) => {
                  setDoctorDepartment(e.target.value);
                  setDoctorPage(1);
                }}
                placeholder="Department slug (e.g. cardiology)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-status">Verification Status</Label>
              <select
                id="adm-doc-status"
                value={doctorVerification}
                onChange={(e) => {
                  setDoctorVerification(e.target.value);
                  setDoctorPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-mode">Consultation Mode</Label>
              <select
                id="adm-doc-mode"
                value={doctorMode}
                onChange={(e) => {
                  setDoctorMode(e.target.value);
                  setDoctorPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All modes</option>
                <option value="in-person">In-person</option>
                <option value="online">Online</option>
                <option value="both">Both</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-doc-active">Profile Activity</Label>
              <select
                id="adm-doc-active"
                value={doctorActive}
                onChange={(e) => {
                  setDoctorActive(e.target.value);
                  setDoctorPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All profiles</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          {doctorsError ? (
            <SectionError message={doctorsError} />
          ) : doctorsLoading && doctors.length === 0 ? (
            <SectionLoading message="Loading doctors..." />
          ) : doctors.length === 0 ? (
            <SectionEmpty
              message={
                hasDoctorFilters
                  ? 'No doctors match your search or filters.'
                  : 'No doctor profiles submitted yet.'
              }
            />
          ) : (
            <div className="space-y-3">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {doc.fullName}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({doc.specialty} · Reg: {doc.registrationNumber})
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {doc.clinicName}, {doc.location} · Fee: {formatBDT(doc.consultationFee)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {doc.verificationStatus}
                    </Badge>
                    {doc.verificationStatus !== 'verified' && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleVerifyDoctor(doc._id, 'verified')}
                        className="bg-teal-600 text-white hover:bg-teal-700"
                      >
                        <CheckCircle2 className="mr-1 size-3.5" />
                        Approve
                      </Button>
                    )}
                    {doc.verificationStatus !== 'rejected' && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => void handleVerifyDoctor(doc._id, 'rejected')}
                      >
                        <XCircle className="mr-1 size-3.5" />
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <AdminPagination
            pagination={doctorsPagination}
            onPageChange={setDoctorPage}
            isLoading={doctorsLoading}
            itemLabel="doctors"
          />
        </CardContent>
      </Card>

      {/* Department Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Create Department</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDepartment} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="adm-dept-name">Department Name</Label>
                <Input
                  id="adm-dept-name"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g., Endocrinology"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-dept-desc">Description</Label>
                <textarea
                  id="adm-dept-desc"
                  rows={3}
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  placeholder="Clinical focus and common consultations..."
                  required
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <Button
                type="submit"
                disabled={creatingDept}
                className="bg-teal-600 text-white hover:bg-teal-700"
              >
                {creatingDept ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 size-4" />
                )}
                Add Department
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Active & Inactive Departments</CardTitle>
                <CardDescription>Search and manage department availability.</CardDescription>
              </div>
              <Badge variant="outline">{departmentsPagination?.total ?? 0} total</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="adm-dept-search">Search Department</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="adm-dept-search"
                    value={deptSearch}
                    onChange={(e) => {
                      setDeptSearch(e.target.value);
                      setDeptPage(1);
                    }}
                    placeholder="Name or slug"
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-dept-status">Status</Label>
                <select
                  id="adm-dept-status"
                  value={deptStatusFilter}
                  onChange={(e) => {
                    setDeptStatusFilter(e.target.value);
                    setDeptPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            {departmentsError ? (
              <SectionError message={departmentsError} />
            ) : departmentsLoading && departments.length === 0 ? (
              <SectionLoading message="Loading departments..." />
            ) : departments.length === 0 ? (
              <SectionEmpty
                message={
                  hasDepartmentFilters
                    ? 'No departments match your search or filters.'
                    : 'No departments created yet.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                {departments.map((dept) => (
                  <div
                    key={dept._id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{dept.name}</p>
                      <p className="text-xs text-muted-foreground">{dept.slug}</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={dept.isActive ? 'outline' : 'secondary'}
                      onClick={() => void handleToggleDepartment(dept)}
                    >
                      {dept.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <AdminPagination
              pagination={departmentsPagination}
              onPageChange={setDeptPage}
              isLoading={departmentsLoading}
              itemLabel="departments"
            />
          </CardContent>
        </Card>
      </div>

      {/* Appointments & Users Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Appointments Overview</CardTitle>
                <CardDescription>Filter, review, and cancel platform bookings.</CardDescription>
              </div>
              <Badge variant="outline">{appointmentsPagination?.total ?? 0} total</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-patient">Patient</Label>
                <Input
                  id="adm-appt-patient"
                  value={apptPatientSearch}
                  onChange={(e) => {
                    setApptPatientSearch(e.target.value);
                    setApptPage(1);
                  }}
                  placeholder="Name, email, or ID"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-doctor">Doctor</Label>
                <Input
                  id="adm-appt-doctor"
                  value={apptDoctorSearch}
                  onChange={(e) => {
                    setApptDoctorSearch(e.target.value);
                    setApptPage(1);
                  }}
                  placeholder="Name, user ID, or doctor ID"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-status">Appointment Status</Label>
                <select
                  id="adm-appt-status"
                  value={apptStatus}
                  onChange={(e) => {
                    setApptStatus(e.target.value);
                    setApptPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-payment">Payment Status</Label>
                <select
                  id="adm-appt-payment"
                  value={apptPaymentStatus}
                  onChange={(e) => {
                    setApptPaymentStatus(e.target.value);
                    setApptPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All payment statuses</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-from">From Date</Label>
                <Input
                  id="adm-appt-from"
                  type="date"
                  value={apptFrom}
                  onChange={(e) => {
                    setApptFrom(e.target.value);
                    setApptPage(1);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-appt-to">To Date</Label>
                <Input
                  id="adm-appt-to"
                  type="date"
                  value={apptTo}
                  onChange={(e) => {
                    setApptTo(e.target.value);
                    setApptPage(1);
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-appt-sort">Sort Order</Label>
                <select
                  id="adm-appt-sort"
                  value={apptSort}
                  onChange={(e) => {
                    setApptSort(e.target.value);
                    setApptPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="createdAt-desc">Newest booked first</option>
                  <option value="slotStart-asc">Appointment date (earliest first)</option>
                  <option value="slotStart-desc">Appointment date (latest first)</option>
                </select>
              </div>
            </div>

            {appointmentsError ? (
              <SectionError message={appointmentsError} />
            ) : appointmentsLoading && appointments.length === 0 ? (
              <SectionLoading message="Loading appointments..." />
            ) : appointments.length === 0 ? (
              <SectionEmpty
                message={
                  hasAppointmentFilters
                    ? 'No appointments match your search or filters.'
                    : 'No appointments recorded.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                {appointments.map((appt) => (
                  <div
                    key={appt._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {appt.patientName} → {appt.doctorName}
                      </p>
                      <p className="text-muted-foreground">
                        {new Date(appt.slotStart).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {appt.status}
                      </Badge>
                      {appt.status === 'confirmed' && (
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          onClick={() => void handleCancelAppointment(appt._id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <AdminPagination
              pagination={appointmentsPagination}
              onPageChange={setApptPage}
              isLoading={appointmentsLoading}
              itemLabel="appointments"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Registered Users</CardTitle>
                <CardDescription>Search and filter platform accounts safely.</CardDescription>
              </div>
              <Badge variant="outline">{usersPagination?.total ?? 0} total</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-user-search">Search Name or Email</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="adm-user-search"
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search by name or email"
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-user-role">Role</Label>
                <select
                  id="adm-user-role"
                  value={userRole}
                  onChange={(e) => {
                    setUserRole(e.target.value);
                    setUserPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All roles</option>
                  <option value="patient">Patient</option>
                  <option value="operator">Doctor / Operator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-user-email">Email Status</Label>
                <select
                  id="adm-user-email"
                  value={userEmailVerified}
                  onChange={(e) => {
                    setUserEmailVerified(e.target.value);
                    setUserPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All email statuses</option>
                  <option value="true">Verified</option>
                  <option value="false">Unverified</option>
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-user-verification">Verification Status</Label>
                <select
                  id="adm-user-verification"
                  value={userVerificationStatus}
                  onChange={(e) => {
                    setUserVerificationStatus(e.target.value);
                    setUserPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">All verification statuses</option>
                  <option value="none">None</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            {usersError ? (
              <SectionError message={usersError} />
            ) : usersLoading && users.length === 0 ? (
              <SectionLoading message="Loading users..." />
            ) : users.length === 0 ? (
              <SectionEmpty
                message={
                  hasUserFilters
                    ? 'No users match your search or filters.'
                    : 'No registered users found.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">{u.name}</p>
                      <p className="truncate text-muted-foreground">{u.email}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {u.role}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            <AdminPagination
              pagination={usersPagination}
              onPageChange={setUserPage}
              isLoading={usersLoading}
              itemLabel="users"
            />
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
