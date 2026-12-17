import { z } from 'zod';

export const loginSchema = z.object({
  role: z.enum(['patient', 'operator', 'admin'], {
    error: 'Please select your account role before signing in.',
  }),
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name is too long.'),
  email: z.string().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter.'),
  role: z.enum(['patient', 'operator']),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
