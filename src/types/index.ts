export type UserRole = 'patient' | 'operator' | 'admin';

export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  image?: string | null;
  emailVerified?: boolean;
}
