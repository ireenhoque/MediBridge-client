'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { HeartPulse, Loader2, Stethoscope, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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
import { authClient } from '@/lib/auth-client';
import { registerSchema, type RegisterFormValues } from '@/lib/validations/auth';
import { cn } from '@/lib/utils';

export default function RegisterPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'patient',
    },
  });

  const selectedRole = useWatch({ control, name: 'role' });

  const onSubmit = async (values: RegisterFormValues) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      } as Parameters<typeof authClient.signUp.email>[0] & { role: 'patient' | 'operator' });

      if (error) {
        toast.error(error.message ?? 'Registration failed.');
        return;
      }

      if (data?.user) {
        if (values.role === 'operator') {
          toast.success(
            'Doctor account created! Your profile is pending administrator verification.',
          );
        } else {
          toast.success('Patient account created! Welcome to MediBridge.');
        }
        router.push('/');
        router.refresh();
      }
    } catch {
      toast.error('Unable to complete registration. Please try again.');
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
          <CardTitle className="text-2xl font-bold">Create your MediBridge account</CardTitle>
          <CardDescription>
            Register as a patient to book care or as a specialist to manage consultations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <GoogleAuthButton label="Sign up with Google" />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t" />
            <span className="mx-3 shrink text-xs uppercase text-muted-foreground">
              or register with email
            </span>
            <div className="flex-grow border-t" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label>Account Role</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue('role', 'patient', { shouldValidate: true })}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-all',
                    selectedRole === 'patient'
                      ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                      : 'border-border hover:bg-muted',
                  )}
                >
                  <UserCheck className="size-5" />
                  <span className="text-sm font-semibold">Patient</span>
                  <span className="text-[11px] text-muted-foreground">Book & manage care</span>
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'operator', { shouldValidate: true })}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-all',
                    selectedRole === 'operator'
                      ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                      : 'border-border hover:bg-muted',
                  )}
                >
                  <Stethoscope className="size-5" />
                  <span className="text-sm font-semibold">Doctor / Operator</span>
                  <span className="text-[11px] text-muted-foreground">
                    Requires verification
                  </span>
                </button>
              </div>
              {errors.role && (
                <p className="text-xs text-destructive">{errors.role.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Dr. Sarah Ahmed or John Doe"
                autoComplete="name"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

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
              <Input
                id="password"
                type="password"
                placeholder="Min 6 chars, 1 uppercase, 1 lowercase"
                autoComplete="new-password"
                {...register('password')}
              />
              <p className="text-[11px] text-muted-foreground">
                Must be at least 6 characters with 1 uppercase and 1 lowercase letter.
              </p>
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
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center border-t pt-4 text-sm text-muted-foreground">
          <span>
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-teal-600 hover:underline">
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
