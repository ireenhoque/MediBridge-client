'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { GoogleAuthButton } from '@/components/shared/GoogleAuthButton';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api';
import { signIn, signOut, useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { loginSchema, type LoginFormValues } from '@/lib/validations/auth';
import type { AuthUser, UserRole } from '@/types';

const ROLE_OPTIONS: Array<{
  value: UserRole;
  label: string;
  icon: typeof UserCheck;
}> = [
  { value: 'patient', label: 'Patient', icon: UserCheck },
  { value: 'operator', label: 'Doctor', icon: Stethoscope },
  { value: 'admin', label: 'Admin', icon: ShieldCheck },
];

const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  operator: 'Doctor/Operator',
  admin: 'Admin',
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending: isSessionPending } = useSession();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      role: 'patient',
      email: '',
      password: '',
    },
  });

  const selectedRole = useWatch({ control, name: 'role' });

  // Verify role after Google OAuth callback
  useEffect(() => {
    const oauthRole = searchParams.get('oauthRole') as UserRole | null;
    if (
      !oauthRole ||
      !['patient', 'operator', 'admin'].includes(oauthRole) ||
      isSessionPending ||
      !session?.user
    ) {
      return;
    }

    let cancelled = false;

    const verifyOAuthRole = async () => {
      try {
        const res = await apiFetch<AuthUser>('/api/users/me');
        const actualRole = res.data?.role;
        if (!actualRole) return;

        if (actualRole !== oauthRole) {
          await signOut();
          if (!cancelled) {
            const msg = `Role mismatch: this Google account is registered as ${ROLE_LABELS[actualRole]}, not ${ROLE_LABELS[oauthRole]}.`;
            setRoleError(msg);
            toast.error(msg);
            router.replace('/login');
          }
          return;
        }

        if (!cancelled) {
          toast.success(`Welcome back, ${res.data?.name ?? 'User'}!`);
          router.replace(`/${actualRole}/dashboard`);
          router.refresh();
        }
      } catch {
        if (!cancelled) {
          toast.error('Unable to verify account role.');
        }
      }
    };

    void verifyOAuthRole();

    return () => {
      cancelled = true;
    };
  }, [searchParams, session, isSessionPending, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    setRoleError(null);
    try {
      const { data, error } = await signIn.email({
        email: values.email,
        password: values.password,
      });

      if (error) {
        toast.error(error.message ?? 'Invalid email or password.');
        return;
      }

      if (!data?.user) {
        toast.error('Unable to sign in. Please try again.');
        return;
      }

      const meRes = await apiFetch<AuthUser>('/api/users/me');
      const actualRole = meRes.data?.role;

      if (!actualRole || actualRole !== values.role) {
        await signOut();
        const actualLabel = actualRole ? ROLE_LABELS[actualRole] : 'another role';
        const selectedLabel = ROLE_LABELS[values.role];
        const msg = `Role mismatch: your account is registered as ${actualLabel}, not ${selectedLabel}. Please select ${actualLabel} to sign in.`;
        setRoleError(msg);
        toast.error(msg);
        return;
      }

      toast.success(`Welcome back, ${meRes.data?.name ?? data.user.name}!`);
      router.push(`/${actualRole}/dashboard`);
      router.refresh();
    } catch {
      toast.error('Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-teal-600 text-white">
            <HeartPulse className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Sign in to MediBridge</CardTitle>
          <CardDescription>
            Select your account role and sign in to access MediBridge
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {roleError && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{roleError}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label>Sign in as</Label>
            <div className="grid grid-cols-3 gap-2">
              {ROLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = selectedRole === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setRoleError(null);
                      setValue('role', option.value, { shouldValidate: true });
                    }}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center transition-all',
                      active
                        ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                        : 'border-border hover:bg-muted',
                    )}
                  >
                    <Icon className="size-4" />
                    <span className="text-xs font-semibold">{option.label}</span>
                  </button>
                );
              })}
            </div>
            {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
          </div>

          <GoogleAuthButton
            label="Sign in with Google"
            callbackPath={`/login?oauthRole=${selectedRole}`}
          />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t" />
            <span className="mx-3 shrink text-xs uppercase text-muted-foreground">
              or continue with email
            </span>
            <div className="flex-grow border-t" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="h-10 w-full bg-teal-600 text-white hover:bg-teal-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Verifying & signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center border-t pt-4 text-sm text-muted-foreground">
          <span>
            New to MediBridge?{' '}
            <Link href="/register" className="font-medium text-teal-600 hover:underline">
              Create an account
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center text-sm text-muted-foreground">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
