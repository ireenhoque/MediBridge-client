'use client';

import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/currency';
import type {
  AdminAnalytics,
  AdminUserRecord,
  Appointment,
  Department,
  DoctorProfile,
} from '@/types';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // New department form
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [creatingDept, setCreatingDept] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<AdminAnalytics>('/api/analytics/admin'),
      apiFetch<DoctorProfile[]>('/api/admin/doctors'),
      apiFetch<Department[]>('/api/admin/departments'),
      apiFetch<Appointment[]>('/api/admin/appointments'),
      apiFetch<AdminUserRecord[]>('/api/users/admin/list'),
    ])
      .then(([analyticsRes, docRes, deptRes, apptRes, userRes]) => {
        if (!active) return;
        setAnalytics(analyticsRes.data ?? null);
        setDoctors(docRes.data ?? []);
        setDepartments(deptRes.data ?? []);
        setAppointments(apptRes.data ?? []);
        setUsers(userRes.data ?? []);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load admin data.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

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
      setRefreshTick((t) => t + 1);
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
      setRefreshTick((t) => t + 1);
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
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update department.');
    }
  };

  const maxMonthlyRevenue = useMemo(() => {
    if (!analytics || analytics.financial.monthlyRevenue.length === 0) return 1;
    return Math.max(1, ...analytics.financial.monthlyRevenue.map((item) => item.revenue));
  }, [analytics]);

  const handleCancelAppointment = async (apptId: string) => {
    try {
      await apiFetch(`/api/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      toast.success('Appointment cancelled by admin.');
      setRefreshTick((t) => t + 1);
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
          {/* Admin Analytics Overview */}
          {analytics ? (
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
                    <p className="text-2xl font-bold">
                      {analytics.financial.successfulPayments}
                    </p>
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
                                {formatBDT(item.revenue)} · {item.paidPayments} successful
                                payment(s)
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
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
              No analytics data available.
            </div>
          )}

          {/* Doctor Verification */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Doctor Verification Management</CardTitle>
              <CardDescription>
                Approve or reject specialist applications before they appear in public search.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {doctors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No doctor profiles submitted yet.</p>
              ) : (
                doctors.map((doc) => (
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
                        {doc.clinicName}, {doc.location} · Fee:{' '}
                        {formatBDT(doc.consultationFee)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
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
                ))
              )}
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
                <CardTitle className="text-lg">Active & Inactive Departments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {departments.map((dept) => (
                  <div
                    key={dept._id}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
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
              </CardContent>
            </Card>
          </div>

          {/* Appointments & Users Overview */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Appointments Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {appointments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No appointments recorded.</p>
                ) : (
                  appointments.slice(0, 8).map((appt) => (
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
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Registered Users</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {users.slice(0, 8).map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-lg border p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">{u.name}</p>
                      <p className="text-muted-foreground">{u.email}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {u.role}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
