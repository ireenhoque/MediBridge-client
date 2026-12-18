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
  phone?: string;
  bio?: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  emailVerified: boolean;
  createdAt: string | null;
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

export interface AdminPaginationMeta extends PaginationMeta {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedDoctorsResponse {
  items: DoctorProfile[];
  pagination: PaginationMeta;
}

export interface BreakWindow {
  startTime: string;
  endTime: string;
}

export interface DaySchedule {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breaks: BreakWindow[];
}

export interface DoctorAvailability {
  _id: string;
  doctorId: string;
  timezone: string;
  weeklySchedule: DaySchedule[];
  unavailableDates: string[];
  updatedAt?: string;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  label: string;
}

export interface DoctorSlotsResponse {
  doctorId: string;
  date: string;
  timezone: string;
  consultationTypes: Array<'in-person' | 'online'>;
  availabilityConfigured?: boolean;
  slots: TimeSlot[];
  bookedSlots?: TimeSlot[];
}

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'rejected';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface AppointmentPrescription {
  medications: string;
  instructions: string;
  issuedAt: string;
}

export interface Appointment {
  _id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  doctorId: string;
  doctorUserId: string;
  doctorName: string;
  departmentSlug: string;
  slotStart: string;
  slotEnd: string;
  consultationType: 'in-person' | 'online';
  consultationFee: number;
  symptoms: string;
  contactPhone?: string;
  medicalHistory?: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  consultationNotes?: string;
  prescription?: AppointmentPrescription;
  createdAt: string;
  updatedAt: string;
}

export type PaymentRecordStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface PaymentRecord {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  stripeSessionId: string;
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  paidAt: string | null;
  failureReason: string | null;
  requiresReconciliation?: boolean;
  reconciliationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutSessionResponse {
  paymentId: string;
  sessionId: string;
  checkoutUrl: string;
}

export interface MonthlyAppointmentMetric {
  month: string;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
}

export interface MonthlyRevenueMetric {
  month: string;
  revenue: number;
  paidPayments: number;
}

export interface OperatorAnalytics {
  doctorId: string;
  totalRevenue: number;
  paidPayments: number;
  averageRating: number;
  reviewCount: number;
  monthlyAppointments: MonthlyAppointmentMetric[];
  monthlyRevenue: MonthlyRevenueMetric[];
}

export interface AdminAnalytics {
  financial: {
    totalCollected: number;
    successfulPayments: number;
    currentMonth: string;
    currentMonthCollected: number;
    monthlyRevenue: MonthlyRevenueMetric[];
  };
  appointments: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    rejected: number;
  };
  doctors: {
    total: number;
    verified: number;
    pending: number;
    rejected: number;
  };
  patients: {
    total: number;
  };
}

export interface ReviewItem {
  _id: string;
  appointmentId?: string;
  doctorId?: string;
  patientName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PaginatedDoctorReviewsResponse {
  averageRating: number;
  reviewCount: number;
  items: ReviewItem[];
  pagination: PaginationMeta;
}

export interface AiSuggestedSpecialist {
  _id: string;
  fullName: string;
  specialty: string;
  consultationFee: number;
  location: string;
  clinicName: string;
  averageRating: number;
  reviewCount: number;
}

export interface AiHealthAssistantResponse {
  reply: string;
  urgency: 'routine' | 'prompt_evaluation' | 'emergency';
  disclaimer: string;
  recommendedDepartment: { slug: string; name: string } | null;
  suggestedSpecialists: AiSuggestedSpecialist[];
}
