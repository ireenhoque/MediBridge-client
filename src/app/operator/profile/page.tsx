'use client';

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileImageUploader } from '@/components/shared/ProfileImageUploader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import type { ConsultationType, Department, DoctorProfile } from '@/types';

export default function OperatorProfilePage() {
  const { user, refetch: refetchSession } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Editable professional fields
  const [fullName, setFullName] = useState('');
  const [departmentSlug, setDepartmentSlug] = useState('general-medicine');
  const [specialty, setSpecialty] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('1');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [consultationFee, setConsultationFee] = useState('50');
  const [location, setLocation] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [bio, setBio] = useState('');
  const [languagesInput, setLanguagesInput] = useState('English');
  const [consultationType, setConsultationType] = useState<ConsultationType>('both');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Department[]>('/api/departments').catch(() => null),
      apiFetch<DoctorProfile>('/api/doctors/me').catch(() => null),
    ])
      .then(([deptRes, docRes]) => {
        if (!active) return;
        setDepartments(deptRes?.data ?? []);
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
          setLanguagesInput(d.languages?.length ? d.languages.join(', ') : 'English');
          setConsultationType(d.consultationType);
        } else if (user?.name) {
          setFullName(user.name);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.name]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(null);
    setError(null);

    const parsedLanguages = languagesInput
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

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
          languages: parsedLanguages.length > 0 ? parsedLanguages : ['English'],
          consultationType,
          isActive: doctorProfile?.isActive ?? true,
        }),
      });
      if (res.data) {
        setDoctorProfile(res.data);
      }
      setSaveSuccess('Specialist profile updated.');
      toast.success('Specialist profile saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save specialist profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const verificationLabel = doctorProfile?.verificationStatus ?? 'Not created';

  return (
    <DashboardShell
      requiredRole="operator"
      title="Doctor / Specialist Profile"
      description="Manage your profile photo, clinical credentials, and consultation details."
    >
      {isLoading ? (
        <div className="h-80 animate-pulse rounded-xl border bg-muted/40" />
      ) : (
        <div className="space-y-6">
          {/* Admin-controlled account & verification info (read-only) */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShieldCheck className="size-5 text-teal-600" />
                  Account & Admin Verification
                </CardTitle>
                <CardDescription>
                  Verification status is controlled by MediBridge administrators and cannot be
                  self-modified.
                </CardDescription>
              </div>
              <Badge variant="outline" className="capitalize">
                Verification: {verificationLabel}
              </Badge>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Account Email</p>
                <p className="font-medium text-foreground">{user?.email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Account Role</p>
                <p className="font-medium text-foreground">Doctor / Operator</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Public Rating</p>
                <p className="font-medium text-foreground">
                  {doctorProfile && doctorProfile.reviewCount > 0
                    ? `${doctorProfile.averageRating.toFixed(1)} (${doctorProfile.reviewCount} reviews)`
                    : 'No reviews yet'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Editable Professional Profile */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Stethoscope className="size-5 text-teal-600" />
                Professional Profile & Photo
              </CardTitle>
              <CardDescription>
                Keep your clinical qualifications, consultation fee, and clinic location up to date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileImageUploader
                currentImageUrl={doctorProfile?.profileImage ?? user?.image}
                displayName={fullName || user?.name || 'Specialist'}
                onUploaded={async (imageUrl) => {
                  setDoctorProfile((prev) =>
                    prev ? { ...prev, profileImage: imageUrl } : prev,
                  );
                  await refetchSession();
                }}
              />

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {saveSuccess && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{saveSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="op-fullName">Full Name</Label>
                  <Input
                    id="op-fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-dept">Department</Label>
                  <select
                    id="op-dept"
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
                  <Label htmlFor="op-spec">Specialty Title</Label>
                  <Input
                    id="op-spec"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="e.g., Interventional Cardiology"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-qual">Qualifications</Label>
                  <Input
                    id="op-qual"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="MBBS, MD, FCPS"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-reg">Registration Number</Label>
                  <Input
                    id="op-reg"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="BMDC-A12345"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="op-exp">Experience (yrs)</Label>
                    <Input
                      id="op-exp"
                      type="number"
                      min={0}
                      max={70}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="op-fee">Fee (৳)</Label>
                    <Input
                      id="op-fee"
                      type="number"
                      min={1}
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-loc">City / Location</Label>
                  <Input
                    id="op-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Dhaka"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-clinic">Clinic / Hospital</Label>
                  <Input
                    id="op-clinic"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="MediBridge Heart Care"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-mode">Consultation Mode</Label>
                  <select
                    id="op-mode"
                    value={consultationType}
                    onChange={(e) => setConsultationType(e.target.value as ConsultationType)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="both">Online & In-Person</option>
                    <option value="online">Online Only</option>
                    <option value="in-person">In-Person Only</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="op-langs">Languages (comma-separated)</Label>
                  <Input
                    id="op-langs"
                    value={languagesInput}
                    onChange={(e) => setLanguagesInput(e.target.value)}
                    placeholder="English, Bengali"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="op-bio">Clinical Biography</Label>
                  <textarea
                    id="op-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div className="sm:col-span-2">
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
                        Save Specialist Profile
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
