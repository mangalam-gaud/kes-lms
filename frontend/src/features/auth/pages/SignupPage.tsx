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
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-primary/25 bg-primary-soft text-primary">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">
            Account request submitted
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your <span className="font-medium text-foreground">{submittedData.role.toLowerCase()}</span>{' '}
            profile request for <span className="font-medium text-foreground">{submittedData.fullName}</span>{' '}
            ({submittedData.identifier}) has been captured for administrator review. Account activation requires institute approval.
          </p>
        </div>
        <div className="space-y-2 rounded-md border border-border bg-secondary/50 p-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Email</span>
            <span className="truncate font-medium text-foreground">{submittedData.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Department</span>
            <span className="font-medium text-foreground">{submittedData.department}</span>
          </div>
        </div>
        <Link
          to="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.02em] text-foreground">
          Request access
        </h1>
        <p className="text-sm text-muted-foreground">
          Submit your details to request an approved student or faculty account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label className="text-[13px] font-medium text-foreground">Account type</Label>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary/60 p-1">
            {(['STUDENT', 'TEACHER'] as const).map((item) => {
              const active = role === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setValue('role', item, { shouldValidate: true })}
                  className={cn(
                    'rounded px-3 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {item === 'STUDENT' ? 'Student' : 'Faculty'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="text-[13px] font-medium text-foreground">
            Full name
          </Label>
          <Input id="fullName" placeholder="Enter your full name" {...register('fullName')} />
          {errors.fullName && (
            <p className="text-xs font-medium text-destructive">{errors.fullName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[13px] font-medium text-foreground">
              Institute email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="name@kesshroffcollege.edu"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="identifier" className="text-[13px] font-medium text-foreground">
              {role === 'STUDENT' ? 'Student ID' : 'Faculty ID'}
            </Label>
            <Input
              id="identifier"
              placeholder={role === 'STUDENT' ? 'e.g. CS20260001' : 'e.g. TCHCS001'}
              className="font-mono"
              {...register('identifier')}
            />
            {errors.identifier && (
              <p className="text-xs font-medium text-destructive">{errors.identifier.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="department" className="text-[13px] font-medium text-foreground">
            Department
          </Label>
          <select
            id="department"
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
            {...register('department')}
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          {errors.department && (
            <p className="text-xs font-medium text-destructive">{errors.department.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] font-medium text-foreground">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create password"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs font-medium text-destructive">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-[13px] font-medium text-foreground">
              Confirm password
            </Label>
            <Input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs font-medium text-destructive">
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
                check.met ? 'font-medium text-foreground' : 'text-muted-foreground'
              )}
            >
              {check.met ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 opacity-45" />
              )}
              <span>{check.label}</span>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          Submit account request
        </button>
      </form>

      <div className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
