import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Check, AlertCircle } from 'lucide-react';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { cn } from '@/lib/utils';

const signupSchema = z
  .object({
    role: z.enum(['STUDENT', 'TEACHER']),
    fullName: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().email('Enter a valid email address'),
    identifier: z.string().trim().min(3, 'Enter your student roll or faculty ID'),
    department: z.string().min(1, 'Select your department'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupFormData = z.infer<typeof signupSchema>;

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Commerce & Accountancy',
  'Management Studies',
  'Data Science & Analytics',
];

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [submittedData, setSubmittedData] = useState<SignupFormData | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: 'STUDENT',
      department: 'Computer Science',
    },
  });

  const role = watch('role');
  const password = watch('password') || '';

  const checks = useMemo(
    () => [
      { label: '8+ characters', met: password.length >= 8 },
      { label: 'Uppercase', met: /[A-Z]/.test(password) },
      { label: 'Lowercase', met: /[a-z]/.test(password) },
      { label: 'Number & symbol', met: /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const onSubmit = async (data: SignupFormData) => {
    setSubmittedData(data);
  };

  if (submittedData) {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#0E1F3D]">
            Account request submitted
          </h1>
          <p className="text-sm leading-relaxed text-[#5E6573]">
            Your <span className="font-medium text-[#0E1F3D]">{submittedData.role.toLowerCase()}</span>{' '}
            profile request for <span className="font-medium text-[#0E1F3D]">{submittedData.fullName}</span>{' '}
            ({submittedData.identifier}) has been captured for administrator review. Account activation requires institute approval.
          </p>
        </div>
        <div className="space-y-2 rounded-md border border-[#E2E5EA] bg-[#FAFAFA] p-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[#5E6573]">Email</span>
            <span className="truncate font-medium text-[#0E1F3D]">{submittedData.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#5E6573]">Department</span>
            <span className="font-medium text-[#0E1F3D]">{submittedData.department}</span>
          </div>
        </div>
        <Link
          to="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1D4ED8]">
          Account request
        </p>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]">
          Request portal access
        </h1>
        <p className="text-sm text-[#5E6573]">
          Submit your details to request an approved student or faculty account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-[#111827]">Account type</Label>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-[#E2E5EA] bg-[#F3F4F6] p-1">
            {(['STUDENT', 'TEACHER'] as const).map((item) => {
              const active = role === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setValue('role', item, { shouldValidate: true })}
                  className={cn(
                    'rounded-[5px] py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-white text-[#0E1F3D] shadow-sm ring-1 ring-[#E2E5EA]'
                      : 'text-[#5E6573] hover:text-[#0E1F3D]'
                  )}
                >
                  {item === 'STUDENT' ? 'Student' : 'Faculty'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="text-sm font-medium text-[#111827]">
            Full name
          </Label>
          <Input
            id="fullName"
            placeholder="Enter your full name"
            className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="text-xs font-medium text-[#B0183A]">{errors.fullName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-medium text-[#111827]">
              Institute email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="name@kesshroffcollege.edu"
              className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs font-medium text-[#B0183A]">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="identifier" className="text-sm font-medium text-[#111827]">
              {role === 'STUDENT' ? 'Student ID' : 'Faculty ID'}
            </Label>
            <Input
              id="identifier"
              placeholder={role === 'STUDENT' ? 'e.g. CS20260001' : 'e.g. TCHCS001'}
              className="h-11 rounded-md border-[#D4D8DF] bg-white font-mono text-sm text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
              {...register('identifier')}
            />
            {errors.identifier && (
              <p className="text-xs font-medium text-[#B0183A]">{errors.identifier.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="department" className="text-sm font-medium text-[#111827]">
            Department
          </Label>
          <select
            id="department"
            className="flex h-11 w-full rounded-md border border-[#D4D8DF] bg-white px-3.5 text-sm text-[#0E1F3D] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            {...register('department')}
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} className="bg-white text-[#0E1F3D]">
                {dept}
              </option>
            ))}
          </select>
          {errors.department && (
            <p className="text-xs font-medium text-[#B0183A]">{errors.department.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-sm font-medium text-[#111827]">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create password"
                className="h-11 rounded-md border-[#D4D8DF] bg-white pr-10 text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 flex h-11 w-10 items-center justify-center text-[#6B7280] transition-colors hover:text-[#0E1F3D]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs font-medium text-[#B0183A]">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-sm font-medium text-[#111827]">
              Confirm password
            </Label>
            <Input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat password"
              className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs font-medium text-[#B0183A]">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1">
          {checks.map((check) => (
            <div
              key={check.label}
              className={cn(
                'flex items-center gap-1.5 text-xs',
                check.met ? 'font-medium text-[#0E1F3D]' : 'text-[#6B7280]'
              )}
            >
              {check.met ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 opacity-50" />
              )}
              <span>{check.label}</span>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
        >
          Submit account request
        </button>
      </form>

      <div className="border-t border-[#E2E5EA] pt-5 text-center text-sm text-[#5E6573]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
