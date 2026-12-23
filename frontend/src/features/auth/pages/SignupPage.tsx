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
        <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-primary/25 bg-primary-soft text-primary">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2 border-b border-foreground/15 pb-5">
          <p className="editorial-kicker text-brass">Request recorded</p>
          <h1 className="font-display text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-foreground">
            Account request <em className="italic font-normal text-primary">submitted</em>
          </h1>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            Your <span className="font-medium text-foreground">{submittedData.role.toLowerCase()}</span>{' '}
            profile request for <span className="font-medium text-foreground">{submittedData.fullName}</span>{' '}
            (<span className="font-mono text-xs">{submittedData.identifier}</span>) has been captured for administrator review. Activation requires institute approval.
          </p>
        </div>
        <div className="divide-y divide-border rounded-sm border border-border bg-background/60 text-[13px]">
          <div className="flex justify-between gap-4 px-4 py-3">
            <span className="editorial-kicker text-muted-foreground">Email</span>
            <span className="truncate font-mono text-xs text-foreground">{submittedData.email}</span>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <span className="editorial-kicker text-muted-foreground">Department</span>
            <span className="font-medium text-foreground">{submittedData.department}</span>
          </div>
        </div>
        <Link
          to="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>New enrollment</span>
        </p>
        <h1 className="font-display text-[32px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground">
          Request <em className="italic font-normal text-primary">access</em>
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          Submit your details for an approved student or faculty account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label className="editorial-kicker text-muted-foreground">Account type</Label>
          <div className="grid grid-cols-2 divide-x divide-border rounded-sm border border-border bg-secondary/50">
            {(['STUDENT', 'TEACHER'] as const).map((item) => {
              const active = role === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setValue('role', item, { shouldValidate: true })}
                  className={cn(
                    'px-3 py-2 text-[13px] font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  {item === 'STUDENT' ? 'Student' : 'Faculty'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="editorial-kicker text-muted-foreground">
            Full name
          </Label>
          <Input id="fullName" placeholder="Enter your full name" {...register('fullName')} />
          {errors.fullName && (
            <p className="text-xs font-medium text-destructive">{errors.fullName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="editorial-kicker text-muted-foreground">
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
            <Label htmlFor="identifier" className="editorial-kicker text-muted-foreground">
              {role === 'STUDENT' ? 'Student ID' : 'Faculty ID'}
            </Label>
            <Input
              id="identifier"
              placeholder={role === 'STUDENT' ? 'Enter student ID' : 'Enter faculty ID'}
              className="font-mono"
              {...register('identifier')}
            />
            {errors.identifier && (
              <p className="text-xs font-medium text-destructive">{errors.identifier.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="department" className="editorial-kicker text-muted-foreground">
            Department
          </Label>
          <select
            id="department"
            className="flex h-10 w-full rounded-sm border border-input bg-card px-3 text-[13.5px] text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
            <Label htmlFor="password" className="editorial-kicker text-muted-foreground">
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
            <Label htmlFor="confirmPassword" className="editorial-kicker text-muted-foreground">
              Confirm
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

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-sm border border-border bg-background/50 px-3.5 py-2.5">
          {checks.map((check) => (
            <div
              key={check.label}
              className={cn(
                'flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.04em]',
                check.met ? 'font-medium text-pine-700 dark:text-pine-300' : 'text-muted-foreground'
              )}
            >
              {check.met ? (
                <Check className="h-3 w-3 shrink-0" />
              ) : (
                <AlertCircle className="h-3 w-3 shrink-0 opacity-45" />
              )}
              <span>{check.label}</span>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92 disabled:opacity-55"
        >
          Submit account request
        </button>
      </form>

      <div className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-primary underline decoration-brass/60 underline-offset-4 transition-colors hover:decoration-brass"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
