export interface DemoDepartment {
  slug: string;
  name: string;
  description: string;
  commonConditions: string[];
  iconName: 'heart' | 'brain' | 'baby' | 'sparkles' | 'bone' | 'stethoscope';
}

export interface DemoSpecialist {
  id: string;
  name: string;
  specialty: string;
  departmentSlug: string;
  qualification: string;
  experienceYears: number;
  location: string;
  clinicName: string;
  consultationFee: number;
  modes: ('Online' | 'In-Person')[];
  nextAvailable: string;
  bio: string;
}

export interface DemoTestimonial {
  id: string;
  author: string;
  context: string;
  quote: string;
}

export const DEMO_DEPARTMENTS: DemoDepartment[] = [
  {
    slug: 'cardiology',
    name: 'Cardiology',
    description:
      'Preventive heart care, hypertension management, ECG interpretation, and chronic cardiovascular follow-ups.',
    commonConditions: ['Hypertension', 'Chest discomfort', 'Arrhythmia'],
    iconName: 'heart',
  },
  {
    slug: 'neurology',
    name: 'Neurology',
    description:
      'Evaluation and ongoing care for migraines, nerve pain, sleep-related neurological issues, and movement disorders.',
    commonConditions: ['Migraine', 'Neuropathy', 'Vertigo'],
    iconName: 'brain',
  },
  {
    slug: 'pediatrics',
    name: 'Pediatrics',
    description:
      'Child wellness checks, developmental guidance, seasonal illness consultations, and immunization counseling.',
    commonConditions: ['Childhood fever', 'Growth tracking', 'Allergies'],
    iconName: 'baby',
  },
  {
    slug: 'dermatology',
    name: 'Dermatology',
    description:
      'Clinical skin, hair, and nail consultations including eczema, acne management, and rash evaluations.',
    commonConditions: ['Eczema', 'Acne', 'Skin rashes'],
    iconName: 'sparkles',
  },
  {
    slug: 'orthopedics',
    name: 'Orthopedics',
    description:
      'Joint pain assessment, sports injury recovery plans, posture rehabilitation, and mobility consultations.',
    commonConditions: ['Knee pain', 'Back strain', 'Sports injuries'],
    iconName: 'bone',
  },
  {
    slug: 'general-medicine',
    name: 'General Medicine',
    description:
      'Primary care consultations, acute symptom triage, lab review, and chronic condition coordination.',
    commonConditions: ['Fever & flu', 'Diabetes care', 'Routine checkups'],
    iconName: 'stethoscope',
  },
];

export const DEMO_SPECIALISTS: DemoSpecialist[] = [
  {
    id: 'demo-spec-1',
    name: 'Dr. Farhana Rahman',
    specialty: 'Cardiology',
    departmentSlug: 'cardiology',
    qualification: 'MBBS, MD (Cardiology)',
    experienceYears: 12,
    location: 'Dhaka',
    clinicName: 'Metro Heart & Vascular Center',
    consultationFee: 65,
    modes: ['Online', 'In-Person'],
    nextAvailable: 'Tomorrow, 10:00 AM',
    bio: 'Focuses on preventive cardiology, blood pressure optimization, and post-discharge cardiac follow-ups.',
  },
  {
    id: 'demo-spec-2',
    name: 'Dr. Tanvir Ahmed',
    specialty: 'Neurology',
    departmentSlug: 'neurology',
    qualification: 'MBBS, FCPS (Neurology)',
    experienceYears: 10,
    location: 'Chattogram',
    clinicName: 'Bayview Neuro Care Clinic',
    consultationFee: 60,
    modes: ['Online', 'In-Person'],
    nextAvailable: 'Tomorrow, 2:30 PM',
    bio: 'Specializes in chronic migraine management, peripheral neuropathy, and telehealth neurological triage.',
  },
  {
    id: 'demo-spec-3',
    name: 'Dr. Nusrat Jahan',
    specialty: 'Pediatrics',
    departmentSlug: 'pediatrics',
    qualification: 'MBBS, DCH, MD (Pediatrics)',
    experienceYears: 9,
    location: 'Dhaka',
    clinicName: 'Crescent Children Wellness',
    consultationFee: 45,
    modes: ['Online', 'In-Person'],
    nextAvailable: 'Today, 5:00 PM',
    bio: 'Provides family-centered pediatric care, nutrition guidance, and timely video follow-ups for parents.',
  },
  {
    id: 'demo-spec-4',
    name: 'Dr. Mahmudul Hasan',
    specialty: 'Dermatology',
    departmentSlug: 'dermatology',
    qualification: 'MBBS, DDV (Dermatology)',
    experienceYears: 8,
    location: 'Sylhet',
    clinicName: 'Sylhet Skin & Laser Studio',
    consultationFee: 40,
    modes: ['Online'],
    nextAvailable: 'Tomorrow, 11:30 AM',
    bio: 'Treats inflammatory skin conditions, acne, and allergic dermatitis with clear, evidence-based plans.',
  },
  {
    id: 'demo-spec-5',
    name: 'Dr. Rafiqul Islam',
    specialty: 'Orthopedics',
    departmentSlug: 'orthopedics',
    qualification: 'MBBS, MS (Orthopedics)',
    experienceYears: 14,
    location: 'Dhaka',
    clinicName: 'Apex Bone & Joint Institute',
    consultationFee: 70,
    modes: ['In-Person'],
    nextAvailable: 'Thu, 4:00 PM',
    bio: 'Experienced in joint preservation, sports injury rehabilitation, and non-surgical spine care.',
  },
  {
    id: 'demo-spec-6',
    name: 'Dr. Samira Chowdhury',
    specialty: 'General Medicine',
    departmentSlug: 'general-medicine',
    qualification: 'MBBS, MRCGP',
    experienceYears: 7,
    location: 'Rajshahi',
    clinicName: 'CareFirst Primary Clinic',
    consultationFee: 30,
    modes: ['Online', 'In-Person'],
    nextAvailable: 'Today, 7:00 PM',
    bio: 'Primary care physician helping patients coordinate diagnostics, chronic care, and specialist referrals.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Find a Verified Specialist',
    description:
      'Filter by medical department, city, consultation fee, and appointment mode to match your care needs.',
  },
  {
    step: '02',
    title: 'Select an Available Slot',
    description:
      'View open consultation times with transparent pricing and zero double-booking conflicts.',
  },
  {
    step: '03',
    title: 'Confirm Securely',
    description:
      'Complete checkout with verified payment confirmation and receive a downloadable receipt.',
  },
  {
    step: '04',
    title: 'Attend Your Consultation',
    description:
      'Meet your specialist online or in-clinic and access your consultation notes and prescriptions.',
  },
];

export const DEMO_TESTIMONIALS: DemoTestimonial[] = [
  {
    id: 't1',
    author: 'Ayesha K. (Sample Patient Story)',
    context: 'Online Cardiology Follow-up',
    quote:
      'Having transparent consultation fees and clear available slots made it easy to schedule a follow-up without calling multiple clinics.',
  },
  {
    id: 't2',
    author: 'Imran H. (Sample Patient Story)',
    context: 'Pediatric Consultation',
    quote:
      'Filtering by department and location saved us hours when looking for an evening pediatric appointment.',
  },
  {
    id: 't3',
    author: 'Dr. S. Karim (Sample Specialist Perspective)',
    context: 'Clinic Schedule Management',
    quote:
      'Structured time slots and pre-visit summaries keep daily patient queues organized and predictable.',
  },
];
