import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Download, Loader2, Menu, Minus, Plus, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import SignInModal from '@/components/auth/SignInModal';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/components/auth/demoAccounts';
import { openPWAInstallModal } from '@/components/PWAInstallPrompt';
import { cn } from '@/lib/utils';
import campusCourtyard from '@/assets/images/campus-courtyard.jpg';
import libraryDesk from '@/assets/images/library-desk.jpg';
import readingRoom from '@/assets/images/reading-room.jpg';

type PreviewRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

const DESK_VIEWS: Record<
  PreviewRole,
  {
    index: string;
    label: string;
    heading: string;
    summary: string;
    metrics: Array<{ label: string; value: string; note: string }>;
    scheduleLabel: string;
    schedule: Array<{ code: string; title: string; meta: string; status: string; live?: boolean }>;
    standingLabel: string;
    standing: Array<{ name: string; sub: string; pct: number }>;
    demoId: string;
    cta: string;
  }
> = {
  STUDENT: {
    index: '01',
    label: 'Student Desk',
    heading: 'Daily schedule, registers, and semester deadlines.',
    summary: 'Everything an enrolled scholar checks before entering a lecture hall or sitting an internal test.',
    metrics: [
      { label: 'Attendance', value: '88.4%', note: 'Above 75% threshold' },
      { label: 'Open Work', value: '02', note: 'Due this week' },
      { label: 'Term Mean', value: '81.2%', note: 'Semester V internal' },
      { label: 'Exams Ahead', value: '03', note: 'Next in 6 days' },
    ],
    scheduleLabel: "Today's timetable",
    schedule: [
      { code: 'BCA-501', title: 'Database Management Systems', meta: 'Prof. Mehta · Room B-204', status: 'Live now', live: true },
      { code: 'BCA-503', title: 'Software Engineering', meta: 'Prof. Kulkarni · Live room', status: '11:30' },
      { code: 'BCA-505', title: 'Web Technologies Lab', meta: 'Prof. Desai · Lab 02', status: '14:00' },
    ],
    standingLabel: 'Subject attendance standing',
    standing: [
      { name: 'Database Management Systems', sub: '23 of 25 attended', pct: 92 },
      { name: 'Software Engineering', sub: '19 of 22 attended', pct: 86 },
      { name: 'Web Technologies', sub: '17 of 18 attended', pct: 94 },
      { name: 'Applied Statistics', sub: '14 of 18 attended', pct: 78 },
    ],
    demoId: 'student-aarav',
    cta: 'Open student demo',
  },
  TEACHER: {
    index: '02',
    label: 'Faculty Desk',
    heading: 'Assigned cohorts, roll-call registers, and grading queues.',
    summary: 'Host browser-native live classrooms, record daily attendance, and publish evaluations per batch.',
    metrics: [
      { label: 'Cohorts', value: '04', note: 'BCA & B.Sc. IT' },
      { label: 'Lectures', value: '03', note: 'One active now' },
      { label: 'To Review', value: '18', note: 'Two open briefs' },
      { label: 'Mean Attend.', value: '84.6%', note: '14-day rolling' },
    ],
    scheduleLabel: 'Teaching schedule',
    schedule: [
      { code: 'TY-BCA', title: 'Database Management Systems', meta: '58 enrolled · Live room', status: 'Live now', live: true },
      { code: 'SY-IT', title: 'Computer Networks', meta: '62 enrolled · Lab 01', status: '12:00' },
      { code: 'TY-BCA', title: 'SQL Practical Evaluation', meta: '29 scripts waiting', status: '15:15' },
    ],
    standingLabel: 'Submission completion by batch',
    standing: [
      { name: 'TY-BCA Assignment 3', sub: '41 of 58 submitted', pct: 71 },
      { name: 'SY-IT Subnetting Quiz', sub: '56 of 62 graded', pct: 90 },
      { name: 'TY-B Normalization Sheet', sub: '49 of 55 submitted', pct: 89 },
      { name: 'FY-A Lab Record 2', sub: '51 of 60 submitted', pct: 85 },
    ],
    demoId: 'faculty',
    cta: 'Open faculty demo',
  },
  ADMIN: {
    index: '03',
    label: 'Administration',
    heading: 'Institute registry, compliance alerts, and room oversight.',
    summary: 'Single vantage point across undergraduate departments, faculty allocations, and live media health.',
    metrics: [
      { label: 'Students', value: '1,284', note: 'Four programmes' },
      { label: 'Attendance', value: '83.9%', note: '12 below 75%' },
      { label: 'Submissions', value: '91.4%', note: 'Current term' },
      { label: 'Pass Rate', value: '88.7%', note: 'Last exam cycle' },
    ],
    scheduleLabel: 'Department services',
    schedule: [
      { code: 'RTC', title: 'Live Classroom Media Nodes', meta: '3 active rooms · 142 seats', status: 'Nominal', live: true },
      { code: 'EXAM', title: 'Semester V Internal Schedule', meta: 'Published to all batches', status: 'Active' },
      { code: 'MAIL', title: 'Circular & Notice Dispatch', meta: 'Campus announcements', status: 'Ready' },
    ],
    standingLabel: 'Compliance by department',
    standing: [
      { name: 'Bachelor of Computer Applications', sub: '342 enrolled', pct: 88 },
      { name: 'B.Sc. Information Technology', sub: '318 enrolled', pct: 85 },
      { name: 'B.Sc. Data Science & Analytics', sub: '214 enrolled', pct: 91 },
      { name: 'B.Com. Honours', sub: '410 enrolled', pct: 80 },
    ],
    demoId: 'admin',
    cta: 'Open admin demo',
  },
};

const ALMANAC_ITEMS = [
  {
    num: 'I.',
    title: 'Browser-native live classrooms & session archives',
    body: 'Launch scheduled lectures straight from the timetable over WebRTC or LiveKit. Recordings and attendance logs file cleanly under each subject.',
  },
  {
    num: 'II.',
    title: 'Daily registers tied to the 75% eligibility norm',
    body: 'Roll-call marks recalculate subject percentages immediately and surface early warnings before university examination forms close.',
  },
  {
    num: 'III.',
    title: 'Timed assessments & structured evaluation ledgers',
    body: 'Distraction-free exam attempts with question palettes and autosaved answers, paired with fast faculty grading and transcript publishing.',
  },
  {
    num: 'IV.',
    title: 'Circulars, syllabi, and installable offline access',
    body: 'Department notices, holidays, reading packs, and downloaded PDFs remain organized across phones and laptops as an installable web application.',
  },
] as const;

const PROGRAMMES = [
  { code: 'BCA', title: 'Bachelor of Computer Applications', dept: 'Computer Science', years: '03 Years', sems: '06' },
  { code: 'BSC-IT', title: 'B.Sc. Information Technology', dept: 'Information Systems', years: '03 Years', sems: '06' },
  { code: 'BSC-DS', title: 'B.Sc. Data Science & Analytics', dept: 'Quantitative Studies', years: '03 Years', sems: '06' },
  { code: 'BCOM-H', title: 'B.Com. Honours (Finance & Accounting)', dept: 'Commerce', years: '03 Years', sems: '06' },
] as const;

const FAQS = [
  {
    q: 'Can I explore the portal before receiving college credentials?',
    a: 'Yes. Use any of the three desk previews above or open Sign in to launch a Student, Faculty, or Administration demo workspace immediately.',
  },
  {
    q: 'How are official student and faculty accounts provisioned?',
    a: 'The college office issues usernames tied to each enrolled cohort or faculty department. Access requests can also be submitted via the registration screen.',
  },
  {
    q: 'Does it work cleanly on mobile phones as well as laptops?',
    a: 'Yes. Every timetable, register, classroom, and exam view is responsive and installs directly to your phone or desktop home screen via PWA support.',
  },
  {
    q: 'How do I recover a forgotten password?',
    a: 'Select Sign in, choose Forgot password, and a time-limited reset link will be dispatched to your registered college email address.',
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

  const currentDesk = DESK_VIEWS[activeRole];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Editorial Top Masthead Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-80">
            <BrandLogo size="md" subtitle="College Portal" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground md:flex"
          >
            <a href="#desk" className="hover:text-foreground transition-colors">
              The Desk
            </a>
            <a href="#almanac" className="hover:text-foreground transition-colors">
              Almanac
            </a>
            <a href="#faculties" className="hover:text-foreground transition-colors">
              Programmes
            </a>
            <a href="#notes" className="hover:text-foreground transition-colors">
              Questions
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <AppearanceMenu align="right" compact />

            {portalPath ? (
              <Link
                to={portalPath}
                className="inline-flex h-9 items-center gap-2 rounded-sm bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <span>Open portal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openSignIn(null)}
                className="inline-flex h-9 items-center rounded-sm bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-card text-foreground md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-card px-5 py-4 md:hidden">
            <nav className="flex flex-col space-y-1 font-mono text-[11.5px] uppercase tracking-[0.12em]">
              {[
                { label: 'The Desk', href: '#desk' },
                { label: 'Almanac', href: '#almanac' },
                { label: 'Programmes', href: '#faculties' },
                { label: 'Questions', href: '#notes' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="border-b border-border/50 py-2.5 text-muted-foreground hover:text-foreground"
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
                className="flex items-center gap-2 py-2.5 text-left text-foreground"
              >
                <Download className="h-3.5 w-3.5 text-brass" />
                <span>Install web app</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Broadsheet Hero — Asymmetric Editorial Grid, Zero Generic Card Soup */}
        <section className="mx-auto max-w-[1320px] px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-24">
          {/* Running dateline */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/20 pb-3 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>K.E.S. Shroff College of Arts &amp; Commerce · Kandivali West, Mumbai</span>
            <span className="text-brass">Edition 2025 — 2026</span>
          </div>

          {/* Monumental Display Headline */}
          <div className="pt-8 pb-8 sm:pt-12 sm:pb-10">
            <h1 className="animate-fade-up max-w-[1080px] font-display text-[clamp(2.65rem,6vw,5.4rem)] font-normal leading-[1.02] tracking-[-0.03em] text-foreground">
              Where lectures, <em className="italic text-primary">registers</em>, and examinations keep one quiet order.
            </h1>
          </div>

          <div className="rule-double mb-10" aria-hidden="true" />

          {/* Asymmetric 4/8 Split: Thesis + Actions left, 35mm Campus Photograph right */}
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-between lg:col-span-4">
              <div className="animate-fade-up-delay-1 space-y-6">
                <p className="text-[16px] leading-[1.68] text-muted-foreground">
                  An institutional learning portal shaped like a modern reading room—uniting daily timetables, live classrooms, attendance eligibility, coursework, and evaluated records for every student and faculty member.
                </p>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  {portalPath ? (
                    <Link
                      to={portalPath}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-primary px-6 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                    >
                      <span>Enter portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openSignIn(null)}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-primary px-6 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                      >
                        <span>Sign in</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => launchDemoById('student-aarav', 'STUDENT')}
                        disabled={isLoading}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-foreground/25 bg-transparent px-5 text-[13.5px] font-medium text-foreground transition-colors hover:border-foreground/55 hover:bg-secondary/60 disabled:opacity-60 whitespace-nowrap"
                      >
                        {busyDemoId === 'student-aarav' && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>Preview Student Desk</span>
                      </button>
                    </>
                  )}
                </div>

                {!portalPath && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    <span>Try:</span>
                    <button
                      type="button"
                      onClick={() => launchDemoById('faculty', 'TEACHER')}
                      disabled={isLoading}
                      className="text-foreground underline decoration-brass/70 underline-offset-4 hover:decoration-brass"
                    >
                      Faculty
                    </button>
                    <span aria-hidden="true">/</span>
                    <button
                      type="button"
                      onClick={() => launchDemoById('admin', 'ADMIN')}
                      disabled={isLoading}
                      className="text-foreground underline decoration-brass/70 underline-offset-4 hover:decoration-brass"
                    >
                      Admin
                    </button>
                    <span aria-hidden="true">/</span>
                    <button
                      type="button"
                      onClick={openPWAInstallModal}
                      className="inline-flex items-center gap-1 text-foreground underline decoration-brass/70 underline-offset-4 hover:decoration-brass"
                    >
                      <Download className="h-3 w-3" />
                      <span>Install</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quiet Editorial Footnotes */}
              <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-border pt-6 lg:mt-0">
                <div>
                  <dt className="editorial-kicker text-muted-foreground">Degrees</dt>
                  <dd className="mt-1.5 font-display text-[30px] font-medium leading-none tabular-nums text-foreground">
                    04
                  </dd>
                </div>
                <div>
                  <dt className="editorial-kicker text-muted-foreground">Eligibility</dt>
                  <dd className="mt-1.5 font-display text-[30px] font-medium leading-none tabular-nums text-foreground">
                    75%
                  </dd>
                </div>
                <div>
                  <dt className="editorial-kicker text-muted-foreground">Terms</dt>
                  <dd className="mt-1.5 font-display text-[30px] font-medium leading-none tabular-nums text-foreground">
                    06
                  </dd>
                </div>
              </dl>
            </div>

            <figure className="animate-fade-up-delay-2 lg:col-span-8">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-foreground/10 bg-secondary">
                <img
                  src={campusCourtyard}
                  alt="Sunlit heritage limestone colonnade at K.E.S. Shroff College campus"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                <span>
                  <strong className="font-medium text-foreground">Fig. 01</strong> — Limestone colonnade &amp; reading courtyard, morning light
                </span>
                <span>35mm Archive</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Interactive Desk Explorer — Hairline Ledger, Zero Card Clutter */}
        <section id="desk" className="border-t border-foreground/15 bg-card">
          <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24">
            <div className="flex flex-col gap-6 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
              <div className="space-y-2">
                <p className="editorial-kicker text-brass">Inside the portal</p>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.025em] text-foreground">
                  Three desks, <em className="italic">one</em> shared record.
                </h2>
              </div>

              {/* Clean Underline Role Switcher */}
              <div
                role="tablist"
                aria-label="Preview workspace role"
                className="flex flex-wrap items-center gap-6"
              >
                {(['STUDENT', 'TEACHER', 'ADMIN'] as const).map((role) => {
                  const view = DESK_VIEWS[role];
                  const active = activeRole === role;
                  return (
                    <button
                      key={role}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setActiveRole(role)}
                      className={cn(
                        'relative pb-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap',
                        active
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span className="mr-1.5 font-mono text-[10.5px] text-brass">
                        {view.index}
                      </span>
                      <span>{view.label}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-12 pt-10 lg:grid-cols-12">
              <div className="flex flex-col justify-between gap-8 lg:col-span-4">
                <div className="space-y-4">
                  <p className="font-display text-[26px] font-normal leading-[1.2] tracking-[-0.02em] text-foreground">
                    {currentDesk.heading}
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-muted-foreground">
                    {currentDesk.summary}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => launchDemoById(currentDesk.demoId, activeRole)}
                    disabled={isLoading}
                    className="inline-flex h-10 items-center gap-2 rounded-sm bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {busyDemoId === currentDesk.demoId && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>{currentDesk.cta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-8 lg:border-l lg:border-border lg:pl-12">
                {/* Ledger Metrics Row */}
                <div className="grid grid-cols-2 divide-border border-b border-border pb-7 sm:grid-cols-4 sm:divide-x">
                  {currentDesk.metrics.map((m, i) => (
                    <div key={m.label} className={cn('py-2 sm:py-0', i > 0 ? 'sm:pl-6' : '', i < 3 ? 'sm:pr-4' : '')}>
                      <p className="editorial-kicker text-muted-foreground">{m.label}</p>
                      <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-foreground">
                        {m.value}
                      </p>
                      <p className="mt-1.5 font-mono text-[10.5px] text-muted-foreground">{m.note}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-10 pt-8 md:grid-cols-2">
                  {/* Schedule Index */}
                  <div>
                    <p className="editorial-kicker mb-4 text-brass">{currentDesk.scheduleLabel}</p>
                    <div className="divide-y divide-border border-t border-border">
                      {currentDesk.schedule.map((row) => (
                        <div key={row.code + row.title} className="flex items-start justify-between gap-4 py-3.5">
                          <div className="min-w-0">
                            <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                              {row.code}
                            </p>
                            <p className="mt-0.5 text-[14px] font-medium text-foreground">
                              {row.title}
                            </p>
                            <p className="mt-0.5 text-[12px] text-muted-foreground">{row.meta}</p>
                          </div>
                          <span
                            className={cn(
                              'shrink-0 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.06em]',
                              row.live ? 'text-pine-600 dark:text-pine-300 font-medium' : 'text-muted-foreground'
                            )}
                          >
                            {row.live && (
                              <span
                                aria-hidden="true"
                                className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle"
                              />
                            )}
                            {row.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Standing Progress Bars */}
                  <div>
                    <p className="editorial-kicker mb-4 text-brass">{currentDesk.standingLabel}</p>
                    <div className="space-y-4 border-t border-border pt-4">
                      {currentDesk.standing.map((item) => (
                        <div key={item.name} className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="truncate text-[13.5px] font-medium text-foreground">
                              {item.name}
                            </span>
                            <span className="shrink-0 font-mono text-[11.5px] font-medium tabular-nums text-foreground">
                              {item.pct}%
                            </span>
                          </div>
                          <div className="h-[3px] w-full bg-border">
                            <div
                              className={cn(
                                'h-full transition-[width] duration-500',
                                item.pct >= 85 ? 'bg-primary' : 'bg-brass'
                              )}
                              style={{ width: `${item.pct}%` }}
                            />
                          </div>
                          <p className="font-mono text-[10.5px] text-muted-foreground">{item.sub}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Almanac & Photo Essay — Pure Print Magazine Spread */}
        <section id="almanac" className="border-t border-foreground/15 bg-background">
          <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-6">
                <p className="editorial-kicker text-brass">The Academic Almanac</p>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.025em] text-foreground">
                  Built like a college ledger, <em className="italic">not</em> another SaaS dashboard.
                </h2>
                <p className="text-[15px] leading-[1.7] text-muted-foreground">
                  Every surface removes noise so students find their next class in one glance and faculty complete registers before leaving the podium.
                </p>

                <figure className="pt-4">
                  <div className="aspect-[4/3] overflow-hidden rounded-[2px] border border-foreground/10 bg-secondary">
                    <img
                      src={libraryDesk}
                      alt="Open linen-bound academic journal, brass desk lamp, and fountain pen on a walnut table"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <figcaption className="mt-2.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    <strong className="font-medium text-foreground">Fig. 02</strong> — Reading desk study, quiet morning session
                  </figcaption>
                </figure>
              </div>

              <div className="lg:col-span-7 lg:pl-8">
                <div className="divide-y divide-border border-y border-foreground/20">
                  {ALMANAC_ITEMS.map((item) => (
                    <article
                      key={item.num}
                      className="grid gap-3 py-7 sm:grid-cols-12 sm:gap-6"
                    >
                      <span className="font-display text-[24px] italic text-brass sm:col-span-2">
                        {item.num}
                      </span>
                      <div className="space-y-2 sm:col-span-10">
                        <h3 className="font-display text-[22px] font-medium leading-snug tracking-[-0.015em] text-foreground">
                          {item.title}
                        </h3>
                        <p className="max-w-xl text-[14.5px] leading-relaxed text-muted-foreground">
                          {item.body}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>

                <figure className="mt-10">
                  <div className="aspect-[16/10] overflow-hidden rounded-[2px] border border-foreground/10 bg-secondary">
                    <img
                      src={readingRoom}
                      alt="Two university students studying open textbooks at a dark oak library table"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <figcaption className="mt-2.5 flex flex-wrap justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    <span>
                      <strong className="font-medium text-foreground">Fig. 03</strong> — Collaborative study room, afternoon light
                    </span>
                    <span>Undergraduate Reading Hall</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Programmes Ledger Table */}
        <section id="faculties" className="border-t border-foreground/15 bg-card">
          <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24">
            <div className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="editorial-kicker text-brass">Degree Index</p>
                <h2 className="font-display text-[clamp(2rem,3.4vw,2.8rem)] font-normal leading-[1.08] tracking-[-0.025em] text-foreground">
                  Undergraduate programmes
                </h2>
              </div>
              <p className="max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
                Structured across six semesters per cohort with unified attendance tracking and internal assessment logs.
              </p>
            </div>

            <div className="overflow-x-auto border-t border-foreground/25">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-3.5 pr-4 font-medium">Code</th>
                    <th className="py-3.5 pr-4 font-medium">Programme</th>
                    <th className="py-3.5 pr-4 font-medium">Department</th>
                    <th className="py-3.5 pr-4 font-medium">Duration</th>
                    <th className="py-3.5 pr-4 font-medium text-right">Semesters</th>
                    <th className="py-3.5 text-right font-medium">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PROGRAMMES.map((p) => (
                    <tr key={p.code} className="group transition-colors hover:bg-secondary/50">
                      <td className="py-5 pr-4 font-mono text-[12px] font-medium text-brass">
                        {p.code}
                      </td>
                      <td className="py-5 pr-4 font-display text-[20px] font-normal text-foreground">
                        {p.title}
                      </td>
                      <td className="py-5 pr-4 text-[13.5px] text-muted-foreground">{p.dept}</td>
                      <td className="py-5 pr-4 font-mono text-[12px] text-muted-foreground">
                        {p.years}
                      </td>
                      <td className="py-5 pr-4 text-right font-mono text-[12px] tabular-nums text-foreground">
                        {p.sems}
                      </td>
                      <td className="py-5 text-right">
                        <button
                          type="button"
                          onClick={() => openSignIn('STUDENT')}
                          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.08em] text-primary underline decoration-brass/60 underline-offset-4 group-hover:decoration-brass"
                        >
                          <span>Enter</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Deep Botanical Pine Signature Closing Band */}
        <section className="border-t border-foreground/15 bg-[#0D2B22] text-[#F6F2EA]">
          <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:flex-row lg:items-center">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
              <img
                src="/brand-crest.jpg"
                alt="K.E.S. Shroff College Crest"
                className="h-20 w-20 shrink-0 rounded-[2px] border border-[#C69749]/45 object-cover sm:h-24 sm:w-24"
              />
              <div className="max-w-xl space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4A85A]">
                  K.E.S. Shroff College · Mumbai
                </p>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.08] tracking-[-0.025em] text-[#F6F2EA]">
                  Step into the term with <em className="italic text-[#D4A85A]">clarity</em>.
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openSignIn(null)}
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#D4A85A] px-6 text-[13.5px] font-medium text-[#081A14] transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <span>Sign in to portal</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={openPWAInstallModal}
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-[#F6F2EA]/30 px-5 text-[13.5px] font-medium text-[#F6F2EA] transition-colors hover:border-[#D4A85A] hover:text-[#D4A85A] whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Install app</span>
              </button>
            </div>
          </div>
        </section>

        {/* Questions & Editorial Colophon */}
        <footer id="notes" className="border-t border-border bg-background">
          <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8">
            <div className="grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="editorial-kicker mb-6 text-brass">Frequently asked</p>
                <div className="divide-y divide-border border-y border-foreground/20">
                  {FAQS.map((faq, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={faq.q}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 py-5 text-left"
                        >
                          <span className="font-display text-[19px] font-normal text-foreground">
                            {faq.q}
                          </span>
                          <span className="shrink-0 text-brass">
                            {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                          </span>
                        </button>
                        {isOpen && (
                          <p className="max-w-xl pb-5 text-[14px] leading-relaxed text-muted-foreground">
                            {faq.a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-10 lg:col-span-5 lg:border-l lg:border-border lg:pl-12">
                <div className="space-y-4">
                  <BrandLogo size="lg" subtitle="Academic Portal" />
                  <p className="max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
                    K.E.S. Shroff College of Arts &amp; Commerce, Bhulabhai Desai Road, Kandivali West, Mumbai — 400067.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  <span>© {new Date().getFullYear()} KES Shroff</span>
                  <Link to="/login" className="hover:text-foreground">
                    Sign in
                  </Link>
                  <button
                    type="button"
                    onClick={openPWAInstallModal}
                    className="hover:text-foreground"
                  >
                    Install PWA
                  </button>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </main>

      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        defaultRole={modalRole}
      />
    </div>
  );
}
