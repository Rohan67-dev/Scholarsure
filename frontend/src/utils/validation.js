import { z } from 'zod';

export const indianMobileRegex = /^[6-9]\d{9}$/;

export function evaluatePasswordStrength(password = '') {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;

  let label = 'Weak';
  let tone = 'error';
  if (score >= 4) {
    label = score === 5 ? 'Strong' : 'Good';
    tone = 'success';
  } else if (score === 3) {
    label = 'Fair';
    tone = 'warning';
  }

  return { checks, score, label, tone };
}

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Please enter your email address or 10-digit mobile number.')
    .refine(
      (val) => z.string().email().safeParse(val).success || indianMobileRegex.test(val),
      'Enter a valid email address or 10-digit Indian mobile number.'
    ),
  password: z.string().min(1, 'Please enter your password.'),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(80, 'Full name must be under 80 characters.'),
    email: z.string().trim().email('Enter a valid email address.'),
    mobile: z
      .string()
      .trim()
      .regex(indianMobileRegex, 'Enter a valid 10-digit Indian mobile number starting with 6-9.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[a-z]/, 'Include at least one lowercase letter.')
      .regex(/\d/, 'Include at least one number.')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    consent: z.boolean().refine((val) => val === true, {
      message: 'You must accept the terms and privacy notice to continue.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Please enter your registered email or mobile number.')
    .refine(
      (val) => z.string().email().safeParse(val).success || indianMobileRegex.test(val),
      'Enter a valid email address or 10-digit Indian mobile number.'
    ),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[a-z]/, 'Include at least one lowercase letter.')
      .regex(/\d/, 'Include at least one number.')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  mobile: z.string().trim().regex(indianMobileRegex, 'Enter a valid 10-digit mobile number.'),
  college: z.string().trim().min(2, 'College name is required.'),
  university: z.string().trim().min(2, 'University name is required.'),
  course: z.string().trim().min(2, 'Course name is required.'),
  academicYear: z.string().min(1, 'Select your academic year.'),
  preferredScholarship: z.string().optional(),
});

export const supportSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  category: z.string().min(1, 'Please select a topic.'),
  message: z.string().trim().min(15, 'Please describe your issue in at least 15 characters.'),
});

