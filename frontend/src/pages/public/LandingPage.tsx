import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ClipboardCheck,
  Cpu,
  Download,
  FileText,
  GraduationCap,
  LineChart,
  Loader2,
  Menu,
  ShieldCheck,
  Smartphone,
  Video,
  X,
  Building2,
  Landmark,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo from '@/components/common/BrandLogo';
import SignInModal from '@/components/auth/SignInModal';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/components/auth/demoAccounts';
import { openPWAInstallModal } from '@/components/PWAInstallPrompt';
import { cn } from '@/lib/utils';

import studentsLibrary from '@/assets/images/students_library_collab_1797770975242.webp';
import professorSeminar from '@/assets/images/professor_seminar_teaching_1797770975064.webp';
import campusHero from '@/assets/images/campus_hero_architecture_1797770208617.webp';
import campusLibraryHall from '@/assets/images/campus_library_hall_1797770208260.webp';
import campusLectureStudio from '@/assets/images/campus_lecture_studio_1797770207629.webp';
import campusColonnade from '@/assets/images/campus_courtyard_detail_1797770206877.webp';

const PROGRAMS = [
  {
    code: 'BCA',
    department: 'Computer Science',
    title: 'Bachelor of Computer Applications',
    duration: '3 Years · Full-Time',
    icon: Cpu,
  },
  {
    code: 'B.Sc. IT',
    department: 'Information Technology',
    title: 'B.Sc. Information Technology',
    duration: '3 Years · Full-Time',
    icon: BookOpen,
  },
  {
    code: 'B.Sc. DS',
    department: 'Data Science & Analytics',
    title: 'B.Sc. Data Science',
    duration: '3 Years · Full-Time',
    icon: LineChart,
  },
  {
    code: 'B.Com. (Hons)',
    department: 'Commerce & Accountancy',
    title: 'B.Com. Honours in Finance',
    duration: '3 Years · Full-Time',
    icon: Landmark,
  },
] as const;

type ShowcaseRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

const WORKSPACES: Record<
  ShowcaseRole,
  {
    label: string;
    eyebrow: string;
    title: string;
    description: string;
    image: string;
    imageAlt: string;
    imageWidth: number;
    imageHeight: number;
    aspectClass: string;
    objectPosition: string;
    points: string[];
    demoId: string;
    cta: string;
  }
> = {
  STUDENT: {
    label: 'Students',
    eyebrow: 'Learner Workspace',
    title: 'Stay effortlessly ahead of every lecture, deadline, and exam.',
    description:
      'A calm daily academic home designed so students spend less time hunting for links and more time actually learning.',
    image: studentsLibrary,
    imageAlt: 'University students collaborating in a sunlit reading hall',
    imageWidth: 1200,
    imageHeight: 670,
    aspectClass: 'aspect-[16/9]',
    objectPosition: 'object-[50%_42%]',
    points: [
      'Weekly timetable with live classes and session recordings',
      'Subject-wise attendance tracking with early threshold alerts',
      'Assignments, submission statuses, and graded feedback',
      'Online examination portal with clear results history',
    ],
    demoId: 'student-aarav',
    cta: 'Open Student demo (Aarav)',
  },
  TEACHER: {
    label: 'Faculty',
    eyebrow: 'Teaching Workspace',
    title: 'Run batches, attendance, and assessments from one focused desk.',
    description:
      'Built for college faculty to streamline repetitive class logistics and keep attention on mentorship and instruction.',
    image: professorSeminar,
    imageAlt: 'Professor leading an engaging university seminar discussion',
    imageWidth: 1000,
    imageHeight: 747,
    aspectClass: 'aspect-[4/3]',
    objectPosition: 'object-[50%_22%]',
    points: [
      'Today’s class schedule, live teaching rooms, and recordings',
      'Fast batch-wise attendance marking with automatic summaries',
      'Publish assignments, review submissions, and track late work',
      'Manage unit exams, pass/fail outcomes, and subject resources',
    ],
    demoId: 'faculty',
    cta: 'Open Faculty demo (Nikhil)',
  },
  ADMIN: {
    label: 'Administration',
    eyebrow: 'Campus Operations',
    title: 'Clear institutional oversight across every department and term.',
    description:
      'Coordinate academic years, programs, timetables, notices, and role-based access from one cohesive governance console.',
    image: campusColonnade,
    imageAlt: 'Limestone campus colonnade walkway in soft daylight',
    imageWidth: 960,
    imageHeight: 717,
    aspectClass: 'aspect-[4/3]',
    objectPosition: 'object-center',
    points: [
      'Manage departments, programs, subjects, and active batches',
      'Monitor campus-wide attendance health and exam trends',
      'Publish targeted notices for students, faculty, or all users',
      'Maintain clean role-based access and academic records',
    ],
    demoId: 'admin',
    cta: 'Open Admin demo',
  },
};

const CORE_CAPABILITIES = [
  {
    icon: Video,
    title: 'Live Classes & Archives',
    description: 'Join scheduled sessions and revisit recorded lectures organized cleanly by subject and batch.',
  },
  {
    icon: ClipboardCheck,
    title: 'Attendance Discipline',
    description: 'Transparent daily registers and early alerts help students and faculty stay on track all term.',
  },
  {
    icon: FileText,
    title: 'Assignments & Grading',
    description: 'Structured coursework briefs, timely submissions, and graded evaluation in one clean timeline.',
  },
  {
    icon: Calendar,
    title: 'Exams & Timetables',
    description: 'Integrated semester schedules, timed assessments, and instant pass/fail performance views.',
  },
] as const;

const FAQS = [
  {
    q: 'How can I explore the portal right away?',
    a: 'Click Sign in to open the login dialog, then select any one-click demo profile (Admin, Nikhil for Faculty, or Aarav and Meera for Students) to enter a live workspace.',
  },
  {
    q: 'Can I install KES LMS on my phone or laptop?',
    a: 'Yes. Select Install App in the top navigation or footer to add KES LMS to your home screen or desktop dock for full-screen launch and offline access to cached schedules.',
  },
  {
    q: 'Who receives official college portal accounts?',
    a: 'Enrolled students, faculty members, and authorized administrators of K.E.S. Shroff College receive individual accounts issued by the college office.',
  },
  {
    q: 'What if I forget my account password?',
    a: 'Use the Forgot password link inside the sign-in dialog and enter your registered institute email to receive password recovery instructions.',
  },
] as const;

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, login, isLoading } = useAuth();
  const [signInOpen, setSignInOpen] = useState(false);
  const [modalRole, setModalRole] = useState<'ADMIN' | 'TEACHER' | 'STUDENT' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState<ShowcaseRole>('STUDENT');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [busyDemoId, setBusyDemoId] = useState<string | null>(null);

  const portalPath =
    isAuthenticated && user?.role ? `/${user.role.toLowerCase()}/dashboard` : null;

  const openSignIn = (role: 'ADMIN' | 'TEACHER' | 'STUDENT' | null = null) => {
    setModalRole(role);
    setSignInOpen(true);
  };

  const handleDirectDemo = async (account: DemoAccount) => {
    setBusyDemoId(account.id);
    try {
      const result = await login(account.username, account.password);
      const payload = result.payload as { mustChangePassword?: boolean; user?: { role?: string } } | string;
      if (result.meta.requestStatus === 'fulfilled' && typeof payload === 'object' && payload?.user?.role) {
        navigate(`/${payload.user.role.toLowerCase()}/dashboard`, { replace: true });
      } else {
        openSignIn(account.role);
      }
    } catch {
      openSignIn(account.role);
    } finally {
      setBusyDemoId(null);
    }
  };

  const currentWorkspace = WORKSPACES[activeWorkspace];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0E1F3D] font-sans selection:bg-[#0E1F3D] selection:text-white">
      {/* Prestigious Sticky Header */}
      <header className="sticky top-0 z-40 h-[72px] border-b border-[#E4E2DC]/90 bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
          <Link to="/" className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-85">
            <BrandLogo size="md" tone="dark" subtitle="K.E.S. Shroff College" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#475569]"
          >
            <a href="#programs" className="whitespace-nowrap transition-colors hover:text-[#0E1F3D]">
              Programs
            </a>
            <a href="#workspaces" className="whitespace-nowrap transition-colors hover:text-[#0E1F3D]">
              Workspaces
            </a>
            <a href="#campus" className="whitespace-nowrap transition-colors hover:text-[#0E1F3D]">
              Campus Life
            </a>
            <a href="#faq" className="whitespace-nowrap transition-colors hover:text-[#0E1F3D]">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={openPWAInstallModal}
              className="hidden sm:inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#D8D5CE] bg-white px-3.5 text-xs font-semibold text-[#0E1F3D] whitespace-nowrap transition-colors hover:border-[#0E1F3D]/40 hover:bg-[#F5F4F0]"
            >
              <Download className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>Install App</span>
            </button>

            {portalPath ? (
              <Link
                to={portalPath}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0E1F3D] px-4 text-sm font-medium text-white whitespace-nowrap shadow-sm transition-colors hover:bg-[#17305C]"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openSignIn(null)}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0E1F3D] px-4 text-sm font-medium text-white whitespace-nowrap shadow-sm transition-colors hover:bg-[#17305C]"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DC] bg-white text-[#0E1F3D] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-b border-[#E4E2DC] bg-white px-5 py-4 shadow-lg md:hidden">
            <nav className="flex flex-col space-y-1 text-sm font-medium">
              {[
                { label: 'Programs', href: '#programs' },
                { label: 'Workspaces', href: '#workspaces' },
                { label: 'Campus Life', href: '#campus' },
                { label: 'FAQ', href: '#faq' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-[#374151] transition-colors hover:bg-[#FAF9F6] hover:text-[#0E1F3D]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPWAInstallModal();
                }}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF]"
              >
                <Download className="h-4 w-4" />
                <span>Install App</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Flagship Editorial Academic Hero */}
        <section className="relative overflow-hidden border-b border-[#E4E2DC]">
          {/* Ultra-subtle architectural grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(14,31,61,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(14,31,61,0.035)_1px,transparent_1px)] bg-[size:64px_64px]"
          />

          <div className="relative mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
              <div className="flex flex-col justify-center space-y-7 lg:col-span-6">
                <div className="space-y-5">
                  <div className="animate-fade-up inline-flex items-center gap-3">
                    <span className="h-px w-8 bg-[#C9A24B]" aria-hidden="true" />
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A7426]">
                      K.E.S. Shroff College · Academic Term 2025–26
                    </span>
                  </div>

                  <h1 className="animate-fade-up-delay-1 font-serif text-[clamp(2rem,4.6vw,4rem)] font-medium leading-[1.06] tracking-[-0.025em] text-[#0E1F3D]">
                    Where academic clarity meets everyday momentum.
                  </h1>

                  <p className="animate-fade-up-delay-2 max-w-[50ch] text-[16px] leading-[1.7] text-[#475569]">
                    A distinguished digital campus bringing lectures, timetables, attendance, coursework, and examinations together for students, faculty, and academic leaders.
                  </p>
                </div>

                <div className="animate-fade-up-delay-2 flex flex-wrap items-center gap-3.5">
                  {portalPath ? (
                    <Link
                      to={portalPath}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0E1F3D] px-6 text-sm font-medium text-white shadow-sm whitespace-nowrap transition-all hover:bg-[#17305C] hover:shadow-md"
                    >
                      <span>Open dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openSignIn(null)}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0E1F3D] px-6 text-sm font-medium text-white shadow-sm whitespace-nowrap transition-all hover:bg-[#17305C] hover:shadow-md"
                    >
                      <span>Enter Campus Portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openPWAInstallModal}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D8D5CE] bg-white px-5 text-sm font-medium text-[#0E1F3D] whitespace-nowrap transition-colors hover:border-[#0E1F3D]/40 hover:bg-[#F5F4F0]"
                  >
                    <Download className="h-4 w-4 text-[#1D4ED8]" />
                    <span>Install App</span>
                  </button>
                </div>
              </div>

              <div className="animate-fade-up-delay-1 lg:col-span-6">
                <div className="relative">
                  {/* Soft decorative corner accent frame */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -right-3 hidden h-full w-full rounded-2xl border border-[#C9A24B]/35 sm:block"
                  />

                  <figure className="relative overflow-hidden rounded-2xl border border-[#E4E2DC] bg-white p-2 shadow-xl">
                    <div className="overflow-hidden rounded-xl aspect-[16/9]">
                      <img
                        src={campusHero}
                        alt="Sunlit stone courtyard and modern glass academic pavilion"
                        width={1280}
                        height={714}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs">
                      <span className="font-serif italic text-[#475569]">
                        Sunlit campus courtyard · Academic pavilion
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#0E1F3D]">
                        <GraduationCap className="h-3.5 w-3.5 text-[#9A7426]" />
                        <span>4 Programs · 3 Portals</span>
                      </span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Academic Capabilities Bar */}
        <section className="border-b border-[#E4E2DC] bg-white">
          <div className="mx-auto grid max-w-[1280px] gap-px bg-[#E4E2DC] sm:grid-cols-2 lg:grid-cols-4">
            {CORE_CAPABILITIES.map((cap) => (
              <div key={cap.title} className="bg-white p-7 sm:p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0E1F3D] text-[#E5C97B]">
                  <cap.icon className="h-[18px] w-[18px]" />
                </span>
                <h2 className="mt-4 font-serif text-lg font-medium text-[#0E1F3D]">
                  {cap.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5E6573]">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Academic Programs Directory */}
        <section id="programs" className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-[#C9A24B]" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7426]">
                  Academic Programs
                </span>
              </div>
              <h2 className="mt-3 font-serif text-3xl sm:text-[40px] font-medium leading-[1.12] tracking-[-0.025em] text-[#0E1F3D]">
                Four departments united under one portal
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#5E6573]">
              Every degree program maintains organized subjects, dedicated faculty batches, timetables, and assessment records.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROGRAMS.map((program) => (
              <div
                key={program.code}
                className="group flex flex-col justify-between rounded-2xl border border-[#E4E2DC] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0E1F3D]/30 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF9F6] text-[#0E1F3D] ring-1 ring-[#E4E2DC] transition-colors group-hover:bg-[#0E1F3D] group-hover:text-[#E5C97B] group-hover:ring-[#0E1F3D]">
                      <program.icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="font-mono text-xs font-medium text-[#9A7426]">
                      {program.code}
                    </span>
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-medium leading-snug text-[#0E1F3D]">
                    {program.title}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[#1D4ED8]">
                    {program.department}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#EAE8E2] pt-4 text-xs text-[#64748B]">
                  <span>{program.duration}</span>
                  <Building2 className="h-3.5 w-3.5 text-[#94A3B8]" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Role Workspaces Showcase */}
        <section id="workspaces" className="border-y border-[#E4E2DC] bg-white">
          <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 bg-[#C9A24B]" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7426]">
                    Dedicated Workspaces
                  </span>
                </div>
                <h2 className="mt-3 font-serif text-3xl sm:text-[40px] font-medium leading-[1.12] tracking-[-0.025em] text-[#0E1F3D]">
                  Tailored for every role on campus
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Workspace roles"
                className="inline-flex max-w-full overflow-x-auto scrollbar-hide rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-1 self-start"
              >
                {(['STUDENT', 'TEACHER', 'ADMIN'] as const).map((role) => {
                  const active = activeWorkspace === role;
                  return (
                    <button
                      key={role}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveWorkspace(role)}
                      className={cn(
                        'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-all sm:px-4',
                        active
                          ? 'bg-[#0E1F3D] text-white shadow-sm'
                          : 'text-[#5E6573] hover:text-[#0E1F3D]'
                      )}
                    >
                      {WORKSPACES[role].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <div
                  className={cn(
                    'overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FAF9F6] shadow-md',
                    currentWorkspace.aspectClass
                  )}
                >
                  <img
                    src={currentWorkspace.image}
                    alt={currentWorkspace.imageAlt}
                    width={currentWorkspace.imageWidth}
                    height={currentWorkspace.imageHeight}
                    loading="lazy"
                    decoding="async"
                    className={cn(
                      'h-full w-full object-cover transition-transform duration-500',
                      currentWorkspace.objectPosition
                    )}
                  />
                </div>
              </div>

              <div className="space-y-6 lg:col-span-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                    {currentWorkspace.eyebrow}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl sm:text-[32px] font-medium leading-[1.18] tracking-[-0.02em] text-[#0E1F3D]">
                    {currentWorkspace.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
                    {currentWorkspace.description}
                  </p>
                </div>

                <ul className="space-y-3 border-t border-[#EAE8E2] pt-5">
                  {currentWorkspace.points.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm text-[#334155]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0D7A5F]/10 text-[#0D7A5F]">
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      const demo = DEMO_ACCOUNTS.find((a) => a.id === currentWorkspace.demoId);
                      if (demo) void handleDirectDemo(demo);
                      else openSignIn(activeWorkspace);
                    }}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0E1F3D] px-6 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#17305C] disabled:opacity-60"
                  >
                    {busyDemoId === currentWorkspace.demoId && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>{currentWorkspace.cta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <Link
                    to="/signup"
                    className="text-sm font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
                  >
                    Request official account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Campus Life Editorial Bento + PWA App Card */}
        <section id="campus" className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#C9A24B]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7426]">
                Campus Environment
              </span>
            </div>
            <h2 className="mt-3 font-serif text-3xl sm:text-[40px] font-medium leading-[1.12] tracking-[-0.025em] text-[#0E1F3D]">
              Designed for calm, focused study everywhere
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Large library card */}
            <figure className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E2DC] bg-white lg:col-span-7">
              <div className="overflow-hidden aspect-[4/3] lg:flex-1">
                <img
                  src={campusLibraryHall}
                  alt="Quiet contemporary reading hall with oak desks and tall daylight windows"
                  width={1100}
                  height={821}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <figcaption className="flex flex-col gap-1 border-t border-[#EAE8E2] p-6">
                <span className="font-serif text-xl font-medium text-[#0E1F3D]">
                  Organized Study Commons
                </span>
                <span className="text-sm text-[#5E6573]">
                  Readings, unit notes, recordings, and coursework gathered cleanly under each enrolled subject.
                </span>
              </figcaption>
            </figure>

            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* Lecture studio card */}
              <figure className="overflow-hidden rounded-2xl border border-[#E4E2DC] bg-white">
                <div className="overflow-hidden aspect-[4/3]">
                  <img
                    src={campusLectureStudio}
                    alt="Minimalist wood university seminar room with skylight"
                    width={960}
                    height={717}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <figcaption className="border-t border-[#EAE8E2] p-5">
                  <p className="font-serif text-lg font-medium text-[#0E1F3D]">
                    Live &amp; Recorded Sessions
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E6573]">
                    Never miss a concept—every lecture links directly to schedules and replay archives.
                  </p>
                </figcaption>
              </figure>

              {/* Installable Mobile App Highlight Card */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-[#0E1F3D] p-6 text-white shadow-lg">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#E5C97B] ring-1 ring-[#D4AF5A]/40">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-2xl font-medium text-white">
                    Take KES LMS with you
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">
                    Install our lightweight web app on iOS, Android, or desktop for instant launch, full-screen focus, and offline access to cached schedules.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openPWAInstallModal}
                  className="mt-6 inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-[#E5C97B] px-4 text-sm font-semibold text-[#0E1F3D] transition-colors hover:bg-[#F0D995]"
                >
                  <Download className="h-4 w-4" />
                  <span>Install Web App</span>
                </button>
              </div>
            </div>

            {/* Bottom wide colonnade banner */}
            <div className="grid items-center overflow-hidden rounded-2xl border border-[#E4E2DC] bg-white md:grid-cols-12 lg:col-span-12">
              <div className="overflow-hidden aspect-[4/3] md:aspect-auto md:h-full md:col-span-5">
                <img
                  src={campusColonnade}
                  alt="Limestone campus colonnade walkway in soft daylight"
                  width={960}
                  height={717}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div className="flex flex-col justify-center gap-4 p-7 sm:p-10 md:col-span-7">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#0D7A5F]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Institutional Trust</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#0E1F3D]">
                  Strictly separated roles for students, faculty, and administration.
                </h3>
                <p className="max-w-[58ch] text-sm leading-relaxed text-[#475569]">
                  Every portal view stays scoped strictly to its verified academic role, protecting institutional records, grades, and daily attendance integrity across the college.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section id="faq" className="border-t border-[#E4E2DC] bg-white">
          <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="space-y-4 lg:col-span-4">
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 bg-[#C9A24B]" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7426]">
                    Support
                  </span>
                </div>
                <h2 className="font-serif text-3xl font-medium tracking-[-0.025em] text-[#0E1F3D]">
                  Common questions
                </h2>
                <p className="text-sm leading-relaxed text-[#5E6573]">
                  Everything students, faculty, and campus offices need to get started quickly.
                </p>
              </div>

              <div className="divide-y divide-[#E4E2DC] border-y border-[#E4E2DC] lg:col-span-8">
                {FAQS.map((item, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? -1 : idx)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-6 py-5 text-left"
                      >
                        <span className="text-[15px] font-medium text-[#0E1F3D]">{item.q}</span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200',
                            open && 'rotate-180 text-[#0E1F3D]'
                          )}
                        />
                      </button>
                      {open && (
                        <p className="max-w-[64ch] pb-5 pr-8 text-sm leading-relaxed text-[#475569]">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Prestigious Closing Callout */}
        <section className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
          <div className="relative overflow-hidden rounded-2xl bg-[#0E1F3D] px-7 py-12 text-white shadow-xl sm:px-12 sm:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#1D4ED8]/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#C9A24B]/20 blur-3xl"
            />

            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C97B]">
                  K.E.S. Shroff College · Mumbai
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-[36px] font-medium leading-tight tracking-[-0.02em] text-white">
                  Step into your campus workspace
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                  Sign in with your college account or explore live Student, Faculty, and Administrator demos right away.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {portalPath ? (
                  <Link
                    to={portalPath}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#0E1F3D] whitespace-nowrap transition-colors hover:bg-[#FAF9F6]"
                  >
                    <span>Open dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openSignIn(null)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#0E1F3D] whitespace-nowrap transition-colors hover:bg-[#FAF9F6]"
                  >
                    <span>Sign in to portal</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={openPWAInstallModal}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-white/15"
                >
                  <Download className="h-4 w-4 text-[#E5C97B]" />
                  <span>Install App</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Refined University Footer */}
      <footer className="border-t border-[#E4E2DC] bg-white">
        <div className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="space-y-2">
              <BrandLogo size="md" tone="dark" />
              <p className="text-xs text-[#64748B]">
                K.E.S. Shroff College · Bhulabhai Desai Road, Kandivali West, Mumbai
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#475569]">
              <a href="#programs" className="transition-colors hover:text-[#0E1F3D]">
                Programs
              </a>
              <a href="#workspaces" className="transition-colors hover:text-[#0E1F3D]">
                Workspaces
              </a>
              <a href="#campus" className="transition-colors hover:text-[#0E1F3D]">
                Campus Life
              </a>
              <button
                type="button"
                onClick={openPWAInstallModal}
                className="transition-colors hover:text-[#0E1F3D]"
              >
                Install App
              </button>
              <Link to="/signup" className="transition-colors hover:text-[#0E1F3D]">
                Request access
              </Link>
              <Link to="/login" className="font-medium text-[#0E1F3D] hover:text-[#1D4ED8]">
                Sign in
              </Link>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAE8E2] pt-6 text-xs text-[#64748B]">
            <span>© {new Date().getFullYear()} K.E.S. Shroff College. All rights reserved.</span>
            <span className="font-mono">keslms.ai.studio</span>
          </div>
        </div>
      </footer>

      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        defaultRole={modalRole}
      />
    </div>
  );
}
