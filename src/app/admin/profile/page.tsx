'use client';

import { AlertCircle, CheckCircle2, Loader2, Save, ShieldCheck } from 'lucide-react';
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
import type { AuthUser } from '@/types';

export default function AdminProfilePage() {
  const { refetch: refetchSession } = useAuth();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<AuthUser>('/api/users/me')
      .then((res) => {
        if (!active || !res.data) return;
        setProfile(res.data);
        setName(res.data.name ?? '');
        setPhone(res.data.phone ?? '');
        setBio(res.data.bio ?? '');
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load admin profile.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(null);
    setError(null);
    try {
      const res = await apiFetch<AuthUser>('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone, bio }),
      });
      if (res.data) {
        setProfile(res.data);
        await refetchSession();
      }
      setSaveSuccess('Administrator profile updated.');
      toast.success('Administrator profile updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update admin profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell
      requiredRole="admin"
      title="Administrator Profile"
      description="Manage your administrator display name, profile photo, and contact details."
    >
      {isLoading ? (
        <div className="h-72 animate-pulse rounded-xl border bg-muted/40" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="size-5 text-teal-600" />
                Administrator Account
              </CardTitle>
              <CardDescription>Platform governance identity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Email Address</p>
                <p className="font-medium text-foreground">{profile?.email}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Account Role</span>
                <Badge className="bg-teal-600 text-white">Admin</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Personal Details & Photo</CardTitle>
              <CardDescription>
                Update your administrator profile information without affecting security settings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileImageUploader
                currentImageUrl={profile?.image}
                displayName={name || profile?.name || 'Admin'}
                onUploaded={async (imageUrl) => {
                  setProfile((prev) => (prev ? { ...prev, image: imageUrl } : prev));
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

              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="a-prof-name">Display Name</Label>
                  <Input
                    id="a-prof-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="a-prof-phone">Contact Phone</Label>
                  <Input
                    id="a-prof-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880..."
                    maxLength={30}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="a-prof-bio">Administrative Note</Label>
                  <textarea
                    id="a-prof-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Optional role description or contact hours..."
                    maxLength={1000}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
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
                      Save Changes
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
