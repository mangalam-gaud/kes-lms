import { z, ZodError } from 'zod';
import { RoleName, isRole } from '../../config/rbac';

export const ROLE_EDITABLE_FIELDS = {
  STUDENT: ['firstName', 'lastName', 'phone', 'email', 'gender', 'dateOfBirth'],
  TEACHER: [
    'firstName',
    'lastName',
    'phone',
    'email',
    'gender',
    'dateOfBirth',
    'qualification',
    'designation',
    'experience',
    'availability',
  ],
  ADMIN: ['firstName', 'lastName', 'phone', 'email'],
} as const satisfies Record<RoleName, readonly string[]>;

const nullablePhone = z
  .union([
    z
      .string()
      .trim()
      .max(20, 'Phone must be at most 20 characters')
      .regex(/^\+?\d[\d\s-]{6,19}$/, 'Invalid phone number'),
    z.literal(''),
    z.null(),
  ])
  .optional();

const nullableGender = z
  .union([z.enum(['MALE', 'FEMALE', 'OTHER']), z.literal(''), z.null()])
  .optional();

const nullableDateOfBirth = z
  .union([
    z
      .string()
      .trim()
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: 'Invalid date of birth',
      }),
    z.literal(''),
    z.null(),
  ])
  .optional();

const nullableExperience = z.preprocess(
  (value) => (value === '' ? null : value),
  z.coerce.number().int().min(0).max(60, 'Experience must be between 0 and 60').nullable().optional()
);

const nullableText = (max: number, label: string) =>
  z
    .union([z.string().trim().max(max, `${label} must be at most ${max} characters`), z.literal(''), z.null()])
    .optional();

const baseProfileFields = {
  firstName: z.string().trim().min(1, 'First name is required').max(100, 'First name is too long').optional(),
  lastName: z.string().trim().min(1, 'Last name is required').max(100, 'Last name is too long').optional(),
  phone: nullablePhone,
  email: z.string().trim().email('Invalid email address').max(254, 'Email is too long').optional(),
};

export const adminProfileUpdateSchema = z
  .object({
    ...baseProfileFields,
  })
  .strict();

export const studentProfileUpdateSchema = z
  .object({
    ...baseProfileFields,
    gender: nullableGender,
    dateOfBirth: nullableDateOfBirth,
  })
  .strict();

export const teacherProfileUpdateSchema = z
  .object({
    ...baseProfileFields,
    gender: nullableGender,
    dateOfBirth: nullableDateOfBirth,
    qualification: nullableText(200, 'Qualification'),
    designation: nullableText(100, 'Designation'),
    experience: nullableExperience,
    availability: z.enum(['AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE']).optional(),
  })
  .strict();

export type AdminProfileUpdateInput = z.infer<typeof adminProfileUpdateSchema>;
export type StudentProfileUpdateInput = z.infer<typeof studentProfileUpdateSchema>;
export type TeacherProfileUpdateInput = z.infer<typeof teacherProfileUpdateSchema>;
export type ProfileUpdateInput = AdminProfileUpdateInput | StudentProfileUpdateInput | TeacherProfileUpdateInput;

export function getEditableFieldsForRole(role: string): readonly string[] {
  if (!isRole(role)) return [];
  return ROLE_EDITABLE_FIELDS[role];
}

export function getProfileUpdateSchema(role: RoleName) {
  switch (role) {
    case 'ADMIN':
      return adminProfileUpdateSchema;
    case 'TEACHER':
      return teacherProfileUpdateSchema;
    case 'STUDENT':
      return studentProfileUpdateSchema;
  }
}

export function formatProfileZodErrors(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys' && Array.isArray(issue.keys)) {
      for (const key of issue.keys) {
        if (!errors[key]) errors[key] = [];
        errors[key].push(`Field "${key}" is not editable for your role`);
      }
      continue;
    }
    const key = issue.path.join('.') || '_root';
    if (!errors[key]) errors[key] = [];
    errors[key].push(issue.message);
  }
  return errors;
}
