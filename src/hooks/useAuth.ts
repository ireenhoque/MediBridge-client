'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { signOut, useSession } from '@/lib/auth-client';
import type { AuthUser, UserRole, VerificationStatus } from '@/types';

function toAuthUser(raw: Record<string, unknown> | undefined): AuthUser | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.email !== 'string') {
    return null;
  }

  const roleValue = raw.role;
  const role: UserRole =
    roleValue === 'operator' || roleValue === 'admin' ? roleValue : 'patient';

  const verValue = raw.verificationStatus;
  const verificationStatus: VerificationStatus =
    verValue === 'pending' || verValue === 'verified' || verValue === 'rejected'
      ? verValue
      : 'none';

  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : '',
    email: raw.email,
    role,
    verificationStatus,
    image: typeof raw.image === 'string' ? raw.image : null,
    emailVerified: Boolean(raw.emailVerified),
  };
}

export function useAuth() {
  const router = useRouter();
  const { data: session, isPending, error, refetch } = useSession();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = toAuthUser(session?.user as Record<string, unknown> | undefined);

  const logout = async () => {
    setIsLoggingOut(true);
    try {
      const { error: signOutError } = await signOut();
      if (signOutError) {
        toast.error(signOutError.message ?? 'Failed to log out.');
        return;
      }
      toast.success('Signed out successfully.');
      router.push('/login');
      router.refresh();
    } catch {
      toast.error('An unexpected error occurred while signing out.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return {
    user,
    session,
    isLoading: isPending,
    isLoggingOut,
    isAuthenticated: Boolean(user),
    error,
    refetch,
    logout,
  };
}
