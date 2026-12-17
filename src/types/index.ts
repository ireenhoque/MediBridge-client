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

export type DepartmentIconName =
  | 'heart'
  | 'brain'
  | 'baby'
  | 'sparkles'
  | 'bone'
  | 'stethoscope';

export interface Department {
  _id: string;
  name: string;
  slug: string;
  description: string;
  iconName: DepartmentIconName;
  commonConditions: string[];
  isActive: boolean;
}

export type ConsultationType = 'in-person' | 'online' | 'both';

export interface DoctorProfile {
  _id: string;
  fullName: string;
  profileImage?: string;
  departmentSlug: string;
  specialty: string;
  qualifications: string;
  experienceYears: number;
  registrationNumber: string;
  consultationFee: number;
  location: string;
  clinicName: string;
  bio: string;
  languages: string[];
  consultationType: ConsultationType;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedDoctorsResponse {
  items: DoctorProfile[];
  pagination: PaginationMeta;
}
