import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Download,
  Loader2,
  Menu,
  Radio,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import SignInModal from '@/components/auth/SignInModal';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/components/auth/demoAccounts';
import { openPWAInstallModal } from '@/components/PWAInstallPrompt';
import { cn } from '@/lib/utils';
import campusDeskPhoto from '@/assets/images/editorial_campus_desk_1797938016607.jpg';
import seminarRoomPhoto from '@/assets/images/seminar_room_daylight_1797938017570.jpg';

type PreviewRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

const WORKSPACE_VIEW: Record<
  PreviewRole,
  {
    label: string;
    heading: string;
    summary: string;
    metrics: Array<{ label: string; value: string; note: string }>;
    scheduleTitle: string;
    schedule: Array<{ code: string; title: string; meta: string; time: string; live?: boolean }>;
    progressTitle: string;
    progress: Array<{ name: string; sub: string; pct: number }>;
    demoId: string;
    cta: string;
  }
> = {
  STUDENT: {
    label: 'Student',
    heading: 'Daily schedule, registers, and semester deadlines',
    summary: 'Everything an enrolled student checks before a lecture or assessment.',
    metrics: [
      { label: 'Attendance', value: '88.4%', note: 'Above 75% norm' },
      { label: 'Pending work', value: '2', note: 'Due this week' },
      { label: 'Average score', value: '81.2%', note: 'Semester V internal' },
      { label: 'Upcoming exams', value: '3', note: 'Next in 6 days' },
    ],
    scheduleTitle: "Today's lectures",
    schedule: [
      { code: 'BCA-501', title: 'Database Management Systems', meta: 'Prof. Mehta · Room B-204', time: 'Live', live: true },
      { code: 'BCA-503', title: 'Software Engineering', meta: 'Prof. Kulkarni · Online room', time: '11:30 AM' },
      { code: 'BCA-505', title: 'Web Technologies Lab', meta: 'Prof. Desai · Computer Lab 2', time: '02:00 PM' },
    ],
    progressTitle: 'Subject attendance standing',
    progress: [
      { name: 'Database Management Systems', sub: '23 of 25 attended', pct: 92 },
      { name: 'Software Engineering', sub: '19 of 22 attended', pct: 86 },
      { name: 'Web Technologies', sub: '17 of 18 attended', pct: 94 },
      { name: 'Applied Statistics', sub: '14 of 18 attended', pct: 78 },
    ],
    demoId: 'student-aarav',
    cta: 'Launch student demo',
  },
  TEACHER: {
    label: 'Faculty',
    heading: 'Assigned batches, attendance marking, and grading queue',
    summary: 'Run live classroom sessions and track submissions across assigned sections.',
    metrics: [
      { label: 'Assigned batches', value: '4', note: 'BCA & B.Sc. IT' },
      { label: "Today's lectures", value: '3', note: 'One active now' },
      { label: 'Pending reviews', value: '18', note: 'Across two tasks' },
      { label: 'Batch attendance', value: '84.6%', note: 'Fourteen-day average' },
    ],
    scheduleTitle: 'Teaching timetable',
    schedule: [
      { code: 'TY-BCA', title: 'Database Management Systems', meta: '58 enrolled · Live classroom', time: 'Live', live: true },
      { code: 'SY-IT', title: 'Computer Networks', meta: '62 enrolled · Lab 1', time: '12:00 PM' },
      { code: 'TY-BCA', title: 'SQL Practical Evaluation', meta: '29 submissions waiting', time: '03:15 PM' },
    ],
    progressTitle: 'Submission completion by batch',
    progress: [
      { name: 'TY-BCA Assignment 3', sub: '41 of 58 submitted', pct: 71 },
      { name: 'SY-IT Subnetting Quiz', sub: '56 of 62 graded', pct: 90 },
      { name: 'TY-B Normalization Sheet', sub: '49 of 55 submitted', pct: 89 },
      { name: 'FY-A Lab Record 2', sub: '51 of 60 submitted', pct: 85 },
    ],
    demoId: 'faculty',
    cta: 'Launch faculty demo',
  },
  ADMIN: {
    label: 'Administrator',
    heading: 'Institute operations, attendance alerts, and service checks',
    summary: 'Oversight across undergraduate departments, faculty allocations, and uptime.',
    metrics: [
      { label: 'Enrolled students', value: '1,284', note: 'Four degree programmes' },
      { label: 'Campus attendance', value: '83.9%', note: '12 below 75%' },
      { label: 'Submission rate', value: '91.4%', note: 'Current term' },
      { label: 'Exam pass rate', value: '88.7%', note: 'Last evaluated cycle' },
    ],
    scheduleTitle: 'Department schedules & services',
    schedule: [
      { code: 'RTC', title: 'Live Classroom Media Nodes', meta: '3 active rooms · 142 connected', time: 'Healthy', live: true },
      { code: 'EXAM', title: 'Semester V Internal Tests', meta: 'Schedule published to batches', time: 'Active' },
      { code: 'MAIL', title: 'Campus Notice Dispatch', meta: 'Circulars and fee reminders', time: 'Ready' },
    ],
    progressTitle: 'Attendance compliance by department',
    progress: [
      { name: 'Bachelor of Computer Applications', sub: '342 active students', pct: 88 },
      { name: 'B.Sc. Information Technology', sub: '318 active students', pct: 85 },
      { name: 'B.Sc. Data Science', sub: '214 active students', pct: 91 },
      { name: 'B.Com. Honours', sub: '410 active students', pct: 80 },
    ],
    demoId: 'admin',
    cta: 'Launch admin demo',
  },
};

const CAPABILITIES = [
  {
    num: '01',
    title: 'Browser-native live classrooms & session archives',
    desc: 'Faculty launch scheduled lectures directly from the timetable with built-in audio, video, and automatic recording links filed back under each subject.',
  },
  {
    num: '02',
    title: 'Daily attendance registers tied to the 75% threshold',
    desc: 'Roll-call entries update subject-level percentages immediately and flag students slipping below university eligibility before internal assessments.',
  },
  {
    num: '03',
    title: 'Timed assessments & structured assignment grading',
    desc: 'Students navigate question palettes with autosaved responses while faculty review, grade, and publish internal score transcripts.',
  },
  {
    num: '04',
    title: 'Department timetables, notices, and offline install',
    desc: 'Weekly schedules, holidays, announcements, and downloaded reading sheets stay organized across mobile and desktop browsers as an installable web app.',
  },
] as const;

const PROGRAMMES = [
  { code: 'BCA', name: 'Bachelor of Computer Applications', department: 'Computer Science', duration: '3 years', semesters: '6' },
  { code: 'BSC-IT', name: 'B.Sc. Information Technology', department: 'Information Systems', duration: '3 years', semesters: '6' },
  { code: 'BSC-DS', name: 'B.Sc. Data Science & Analytics', department: 'Quantitative Studies', duration: '3 years', semesters: '6' },
  { code: 'BCOM-H', name: 'B.Com. Honours (Finance & Accounting)', department: 'Commerce', duration: '3 years', semesters: '6' },
] as const;

const FAQS = [
  {
    q: 'Can I preview the platform without an account?',
    a: 'Yes. Select any role below or open the sign-in screen to enter pre-configured Student, Faculty, or Admin workspaces in one click.',
  },
  {
    q: 'How are student and faculty credentials issued?',
    a: 'The college office provisions official accounts for enrolled students, faculty, and administrative staff. Prospective users can also request access from the registration page.',
  },
  {
    q: 'Does the portal work on phones as well as laptops?',
    a: 'Yes. Every timetable, classroom, and exam view is responsive and can be added to your phone or desktop home screen via the Progressive Web App installer.',
  },
  {
    q: 'What should I do if I forget my password?',
    a: 'Open Sign in and select Forgot password to receive a reset link at your registered institute email address.',
  },
] as const;

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, login, isLoading } = useAuth();
  const [signInOpen, setSignInOpen] = useState(false);
  const [modalRole, setModalRole] = useState<PreviewRole | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<PreviewRole>('STUDENT');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [busyDemoId, setBusyDemoId] = useState<string | null>(null);
  const [deskImgFailed, setDeskImgFailed] = useState(false);
  const [roomImgFailed, setRoomImgFailed] = useState(false);

  const portalPath =
    isAuthenticated && user?.role ? `/${user.role.toLowerCase()}/dashboard` : null;

  const openSignIn = (role: PreviewRole | null = null) => {
    setModalRole(role);
    setSignInOpen(true);
  };

  const handleDirectDemo = async (account: DemoAccount) => {
    setBusyDemoId(account.id);
    try {
      const result = await login(account.username, account.password);
      const payload = result.payload as { user?: { role?: string } } | string;
      if (
        result.meta.requestStatus === 'fulfilled' &&
        typeof payload === 'object' &&
        payload?.user?.role
      ) {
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

  const launchDemoById = (id: string, fallbackRole: PreviewRole) => {
    const demo = DEMO_ACCOUNTS.find((a) => a.id === id);
    if (demo) void handleDirectDemo(demo);
    else openSignIn(fallbackRole);
  };

  const currentView = WORKSPACE_VIEW[activeRole];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-8 px-5 sm:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-85">
            <BrandLogo size="md" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-[13.5px] font-medium text-muted-foreground md:flex"
          >
            <a href="#workspace" className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-foreground hover:underline">
              Workspace
            </a>
            <a href="#curriculum" className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-foreground hover:underline">
              Capabilities
            </a>
            <a href="#departments" className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-foreground hover:underline">
              Departments
            </a>
            <a href="#support" className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-foreground hover:underline">
              Support
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <AppearanceMenu align="right" compact />

            {portalPath ? (
              <Link
                to={portalPath}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              >
                <span>Open portal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openSignIn(null)}
                className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-card px-5 py-3 md:hidden">
            <nav className="flex flex-col space-y-1 text-sm">
              {[
                { label: 'Workspace', href: '#workspace' },
                { label: 'Capabilities', href: '#curriculum' },
                { label: 'Departments', href: '#departments' },
                { label: 'Support', href: '#support' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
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
                className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Download className="h-4 w-4" />
                <span>Install app</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Hero: Left-Aligned Editorial Split + Real Study Photography */}
        <section className="mx-auto max-w-[1240px] px-5 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-24">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-between lg:col-span-6 lg:py-2">
              <div>
                <p className="text-[13px] font-medium text-muted-foreground">
                  K.E.S. Shroff College of Arts &amp; Commerce · Mumbai
                </p>

                <h1 className="animate-fade-up mt-4 max-w-xl font-display text-[clamp(2.35rem,4.3vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-foreground">
                  Coursework, attendance, and live classes in one academic ledger.
                </h1>

                <p className="animate-fade-up-delay-1 mt-5 max-w-lg text-[16px] leading-[1.6] text-muted-foreground">
                  A structured learning portal connecting undergraduate schedules, daily registers, online exams, and lecture recordings for students, faculty, and department offices.
                </p>

                <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center gap-3">
                  {portalPath ? (
                    <Link
                      to={portalPath}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-[14px] font-medium text-primary-foreground whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                    >
                      <span>Continue to dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openSignIn(null)}
                        className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-[14px] font-medium text-primary-foreground whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                      >
                        <span>Sign in to portal</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => launchDemoById('student-aarav', 'STUDENT')}
                        disabled={isLoading}
                        className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-card px-5 text-[14px] font-medium text-foreground whitespace-nowrap shrink-0 transition-colors hover:bg-secondary disabled:opacity-60"
                      >
                        {busyDemoId === 'student-aarav' && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Try Student Demo</span>
                      </button>
                    </>
                  )}
                </div>

                {!portalPath && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
                    <span>Direct workspace preview:</span>
                    <button
                      type="button"
                      onClick={() => launchDemoById('faculty', 'TEACHER')}
                      disabled={isLoading}
                      className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      Faculty demo
                    </button>
                    <span aria-hidden="true">/</span>
                    <button
                      type="button"
                      onClick={() => launchDemoById('admin', 'ADMIN')}
                      disabled={isLoading}
                      className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      Admin demo
                    </button>
                    <span aria-hidden="true">/</span>
                    <button
                      type="button"
                      onClick={openPWAInstallModal}
                      className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Install app</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Clean Tabular Summary Strip — Hairline Divider, No Cards */}
              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-border pt-6">
                <div>
                  <p className="font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-[28px]">
                    4
                  </p>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
                    Undergraduate degree programmes
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-[28px]">
                    75%
                  </p>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
                    Automated eligibility tracking
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-[28px]">
                    6
                  </p>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
                    Semesters per cohort record
                  </p>
                </div>
              </div>
            </div>

            {/* Right Framed Editorial Photography */}
            <div className="relative min-h-[340px] overflow-hidden rounded-lg border border-border bg-secondary lg:col-span-6 lg:min-h-[490px]">
              {!deskImgFailed ? (
                <img
                  src={campusDeskPhoto}
                  alt="University study desk with linen-bound textbook and handwritten grid notes by a sunlit campus window"
                  referrerPolicy="no-referrer"
                  onError={() => setDeskImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-secondary p-8 text-center">
                  <BookOpen className="h-8 w-8 text-primary" />
                  <p className="mt-3 font-display text-lg font-medium text-foreground">
                    K.E.S. Shroff Academic Workspace
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-6 pb-5 pt-16 text-white">
                <p className="text-[12.5px] text-white/80">
                  Academic Term 2025–2026 · Kandivali West, Mumbai
                </p>
                <p className="mt-0.5 font-display text-[17px] font-medium text-white">
                  Built for daily lectures, registers, and internal evaluation
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Role Ledger on Tonal Mineral Plane — Open Hairline Layout, Zero Fake Browser Dots */}
        <section id="workspace" className="border-y border-border bg-secondary">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-22">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <h2 className="font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-[34px]">
                  Structured views for every campus role
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  Switch between Student, Faculty, and Administrator views to inspect the live workspace layout.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Inspect role workspace"
                className="inline-flex w-fit items-center gap-1 rounded-md border border-border bg-card p-1"
              >
                {(['STUDENT', 'TEACHER', 'ADMIN'] as const).map((role) => {
                  const active = activeRole === role;
                  return (
                    <button
                      key={role}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setActiveRole(role)}
                      className={cn(
                        'rounded px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors',
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {WORKSPACE_VIEW[role].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Clean Sheet — Divided by Hairlines, Not Box Cages */}
            <div className="mt-8 overflow-hidden rounded-lg border border-border bg-card">
              {/* Role Banner Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-muted-foreground">
                    {currentView.label} view · {currentView.summary}
                  </p>
                  <h3 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                    {currentView.heading}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => launchDemoById(currentView.demoId, activeRole)}
                  disabled={isLoading}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-4 text-[13px] font-medium text-foreground whitespace-nowrap shrink-0 transition-colors hover:bg-secondary disabled:opacity-60"
                >
                  {busyDemoId === currentView.demoId && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{currentView.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Unboxed 4-Metric Hairline Strip */}
              <div className="grid grid-cols-2 divide-y divide-border border-b border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                {currentView.metrics.map((m) => (
                  <div key={m.label} className="px-6 py-4">
                    <p className="text-[12px] text-muted-foreground">{m.label}</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                      {m.value}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">{m.note}</p>
                  </div>
                ))}
              </div>

              {/* Open 2-Column Content */}
              <div className="grid divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                <div className="p-6 lg:col-span-6">
                  <p className="text-[13px] font-semibold text-foreground">
                    {currentView.scheduleTitle}
                  </p>
                  <div className="mt-4 divide-y divide-border">
                    {currentView.schedule.map((row) => (
                      <div
                        key={row.title}
                        className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-foreground">
                            {row.title}
                          </p>
                          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                            <span className="font-mono text-[11.5px]">{row.code}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{row.meta}</span>
                          </p>
                        </div>
                        {row.live ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-oxblood-600 dark:text-oxblood-400">
                            <Radio className="h-3.5 w-3.5" />
                            <span>{row.time}</span>
                          </span>
                        ) : (
                          <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
                            {row.time}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 lg:col-span-6">
                  <p className="text-[13px] font-semibold text-foreground">
                    {currentView.progressTitle}
                  </p>
                  <div className="mt-4 space-y-4">
                    {currentView.progress.map((item) => (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <span className="truncate text-[13.5px] font-medium text-foreground">
                              {item.name}
                            </span>
                            <span className="ml-2 text-[12px] text-muted-foreground">
                              {item.sub}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[12.5px] font-medium text-foreground tabular-nums">
                            {item.pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities: Architectural Photo + Clean Numbered List (Zero Bento Slop) */}
        <section id="curriculum" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div>
                <h2 className="font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-[34px]">
                  Built around how a college term actually runs
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
                  Every module connects back to official batches, subjects, and rosters so nothing is entered twice.
                </p>
              </div>

              <div className="overflow-hidden rounded-lg border border-border bg-secondary aspect-[16/10]">
                {!roomImgFailed ? (
                  <img
                    src={seminarRoomPhoto}
                    alt="Sunlit university seminar room with birch wood tables and tall steel windows"
                    referrerPolicy="no-referrer"
                    onError={() => setRoomImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-6 text-sm text-muted-foreground">
                    K.E.S. Shroff Seminar Wing
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-border border-y border-border lg:col-span-6">
              {CAPABILITIES.map((cap) => (
                <div key={cap.num} className="grid gap-3 py-6 sm:grid-cols-12 sm:gap-6">
                  <span className="font-mono text-[13px] font-medium text-primary sm:col-span-2">
                    {cap.num}.
                  </span>
                  <div className="sm:col-span-10">
                    <h3 className="font-display text-[18px] font-semibold leading-snug tracking-[-0.015em] text-foreground">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
                      {cap.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Programmes Directory Table */}
        <section id="departments" className="border-t border-border bg-secondary">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-[28px] font-semibold tracking-[-0.025em] text-foreground sm:text-[32px]">
                  Supported undergraduate programmes
                </h2>
                <p className="mt-2 text-[14.5px] text-muted-foreground">
                  Departments actively scheduled and tracked inside KES Shroff LMS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSignIn(null)}
                className="inline-flex w-fit items-center gap-1.5 text-[13.5px] font-medium text-primary underline-offset-4 hover:underline"
              >
                <span>Open portal</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full min-w-[600px] text-left text-[14px]">
                <thead>
                  <tr className="border-b border-border text-[12px] font-medium text-muted-foreground">
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-5 py-3.5">Programme</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Duration</th>
                    <th className="px-5 py-3.5 text-right">Semesters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PROGRAMMES.map((p) => (
                    <tr
                      key={p.code}
                      onClick={() => openSignIn(null)}
                      className="cursor-pointer transition-colors hover:bg-secondary/60"
                    >
                      <td className="px-5 py-4 font-mono text-[12.5px] font-medium text-primary">
                        {p.code}
                      </td>
                      <td className="px-5 py-4 font-medium text-foreground">{p.name}</td>
                      <td className="px-5 py-4 text-muted-foreground">{p.department}</td>
                      <td className="px-5 py-4 text-muted-foreground">{p.duration}</td>
                      <td className="px-5 py-4 text-right font-mono text-muted-foreground tabular-nums">
                        {p.semesters}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Compact Support FAQ */}
        <section id="support" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <h2 className="font-display text-[28px] font-semibold tracking-[-0.025em] text-foreground">
                Frequently asked questions
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
                Quick guidance on demo accounts, campus login credentials, and installing the web app.
              </p>
              <button
                type="button"
                onClick={openPWAInstallModal}
                className="mt-6 inline-flex items-center gap-2 text-[13.5px] font-medium text-primary underline-offset-4 hover:underline"
              >
                <Download className="h-4 w-4" />
                <span>Install on desktop or mobile</span>
              </button>
            </div>

            <div className="divide-y divide-border border-y border-border lg:col-span-8">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-6 py-4 text-left"
                    >
                      <span className="text-[15px] font-medium text-foreground">{item.q}</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150',
                          open && 'rotate-180 text-foreground'
                        )}
                      />
                    </button>
                    {open && (
                      <p className="max-w-[65ch] pb-4 text-[14px] leading-[1.6] text-muted-foreground">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <BrandLogo size="sm" />
              <span className="hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
              <span className="text-[13px] text-muted-foreground">
                Bhulabhai Desai Road, Kandivali West, Mumbai 400067
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
              <a href="#workspace" className="hover:text-foreground">
                Workspace
              </a>
              <a href="#curriculum" className="hover:text-foreground">
                Capabilities
              </a>
              <a href="#departments" className="hover:text-foreground">
                Departments
              </a>
              <Link to="/signup" className="hover:text-foreground">
                Request access
              </Link>
              <Link to="/login" className="font-medium text-foreground hover:underline underline-offset-4">
                Sign in
              </Link>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-[12px] text-muted-foreground">
            <span>© {new Date().getFullYear()} K.E.S. Shroff College</span>
            <span>Academic Learning Management System</span>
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
