import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Menu, Minus, Plus, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import SignInModal from '@/components/auth/SignInModal';
import { openPWAInstallModal } from '@/components/PWAInstallPrompt';
import { cn } from '@/lib/utils';
import campusCourtyard from '@/assets/images/campus-courtyard.jpg';
import readingRoom from '@/assets/images/reading-room.jpg';
import libraryDesk from '@/assets/images/library-desk.jpg';

type RoleTab = 'STUDENT' | 'TEACHER' | 'ADMIN';

const ROLE_OVERVIEW: Record<
  RoleTab,
  {
    label: string;
    heading: string;
    summary: string;
    items: Array<{ title: string; detail: string }>;
  }
> = {
  STUDENT: {
    label: 'Student',
    heading: 'Everything for your semester, in one place',
    summary:
      'Sign in with your college ID to access your schedule, live classes, coursework, and academic records.',
    items: [
      { title: 'Daily timetable', detail: 'View scheduled classes and join live sessions from one page.' },
      { title: 'Attendance record', detail: 'Track your subject-wise standing against college requirements.' },
      { title: 'Assignments & exams', detail: 'Submit coursework on time and complete scheduled assessments.' },
      { title: 'Results & notices', detail: 'Read published grades, circulars, and study materials anytime.' },
    ],
  },
  TEACHER: {
    label: 'Faculty',
    heading: 'Focused tools for teaching and evaluation',
    summary:
      'Manage your assigned classes, record daily attendance, share study materials, and review submissions.',
    items: [
      { title: 'Live sessions', detail: 'Start and manage scheduled classes directly from your timetable.' },
      { title: 'Attendance marking', detail: 'Complete roll call quickly for each batch and subject.' },
      { title: 'Coursework review', detail: 'Publish assignments and grade student submissions in one place.' },
      { title: 'Class announcements', detail: 'Share notices, notes, and updates with your students.' },
    ],
  },
  ADMIN: {
    label: 'Admin',
    heading: 'Organized oversight for college administration',
    summary:
      'Coordinate departments, academic calendars, student and faculty records, and official notices privately.',
    items: [
      { title: 'Academic structure', detail: 'Manage programmes, subjects, batches, and term schedules.' },
      { title: 'People & access', detail: 'Administer authorized student and faculty accounts.' },
      { title: 'Notices & communication', detail: 'Publish college announcements and exam schedules.' },
      { title: 'Reports & records', detail: 'Review attendance and academic records when authorized.' },
    ],
  },
};

const PROGRAMMES = [
  { code: 'BCA', title: 'Bachelor of Computer Applications', dept: 'Computer Science', duration: '3 years' },
  { code: 'BSC-IT', title: 'B.Sc. Information Technology', dept: 'Information Systems', duration: '3 years' },
  { code: 'BSC-DS', title: 'B.Sc. Data Science & Analytics', dept: 'Quantitative Studies', duration: '3 years' },
  { code: 'BCOM-H', title: 'B.Com. Honours (Finance & Accounting)', dept: 'Commerce', duration: '3 years' },
] as const;

const FAQS = [
  {
    q: 'How do I get an account?',
    a: 'Accounts are issued by the college administration office. If you are a student or faculty member without login details, submit a request from the sign-in screen.',
  },
  {
    q: 'Is my academic information kept private?',
    a: 'Yes. Personal schedules, attendance, grades, and college records are only visible after signing in with an authorized account.',
  },
  {
    q: 'Do I need to install extra software to join classes?',
    a: 'No. Everything works directly inside a modern web browser on laptops, tablets, and mobile phones.',
  },
  {
    q: 'How do I reset a forgotten password?',
    a: 'Select Sign in, choose Forgot password, and follow the instructions sent to your registered college email address.',
  },
] as const;

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [signInOpen, setSignInOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<RoleTab>('STUDENT');
  const [openFaq, setOpenFaq] = useState<number>(0);

  const portalPath =
    isAuthenticated && user?.role ? `/${user.role.toLowerCase()}/dashboard` : null;

  const currentRole = ROLE_OVERVIEW[activeRole];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 sm:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-80">
            <BrandLogo size="sm" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-[14px] font-medium text-muted-foreground md:flex"
          >
            <a href="#overview" className="whitespace-nowrap transition-colors hover:text-foreground">
              Overview
            </a>
            <a href="#features" className="whitespace-nowrap transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#programmes" className="whitespace-nowrap transition-colors hover:text-foreground">
              Programmes
            </a>
            <a href="#faq" className="whitespace-nowrap transition-colors hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {portalPath ? (
              <Link
                to={portalPath}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <span>Open dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSignInOpen(true)}
                className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-card px-6 py-4 md:hidden">
            <nav className="flex flex-col text-[14px] font-medium">
              {[
                { label: 'Overview', href: '#overview' },
                { label: 'Features', href: '#features' },
                { label: 'Programmes', href: '#programmes' },
                { label: 'FAQ', href: '#faq' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="border-b border-border/60 py-3 text-muted-foreground hover:text-foreground"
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
                className="flex items-center gap-2 py-3 text-left text-foreground"
              >
                <Download className="h-4 w-4" />
                <span>Install app</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Flagship Centered Hero — Zero Internal Data or Tech Disclosure */}
        <section className="mx-auto max-w-[1200px] px-6 pt-16 pb-20 sm:px-8 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-[760px] text-center">
            <p className="animate-fade-up text-[13px] font-medium text-muted-foreground">
              K.E.S. Shroff College of Arts &amp; Commerce · Mumbai
            </p>

            <h1 className="animate-fade-up mt-4 font-display text-[clamp(2.55rem,5.4vw,4.35rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-foreground">
              The modern workspace for college academics.
            </h1>

            <p className="animate-fade-up-delay-1 mx-auto mt-6 max-w-[52ch] text-[17px] leading-[1.6] text-muted-foreground">
              One private portal for live classes, attendance, coursework, timetables, and exams. Sign in with your authorized college account to continue.
            </p>

            <div className="animate-fade-up-delay-1 mt-9 flex flex-wrap items-center justify-center gap-3">
              {portalPath ? (
                <Link
                  to={portalPath}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <span>Go to dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSignInOpen(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                  >
                    <span>Sign in</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <Link
                    to="/signup"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-[14px] font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap"
                  >
                    <span>Request access</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Full-Width Architectural Campus Photograph */}
          <div className="animate-fade-up-delay-2 mt-14 overflow-hidden rounded-2xl bg-secondary shadow-elevated sm:mt-16">
            <div className="aspect-[16/9] w-full overflow-hidden">
              <img
                src={campusCourtyard}
                alt="Campus courtyard at K.E.S. Shroff College"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Role Overview — Clean Hairlines Only, Zero Sample Data */}
        <section id="overview" className="border-t border-border bg-secondary/50">
          <div className="mx-auto max-w-[1200px] px-6 py-20 sm:px-8 sm:py-28">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl space-y-2">
                <p className="text-[13px] font-medium text-brass">Built for campus life</p>
                <h2 className="font-display text-[clamp(1.9rem,3.4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground">
                  One portal, tailored to your role.
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Workspace roles"
                className="inline-flex rounded-lg border border-border bg-background p-1"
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
                        'rounded-md px-4 py-1.5 text-[13.5px] font-medium transition-colors whitespace-nowrap',
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {ROLE_OVERVIEW[role].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-card shadow-elevated">
              <div className="flex flex-col gap-5 border-b border-border px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <div className="max-w-xl space-y-1.5">
                  <h3 className="font-display text-[21px] font-semibold tracking-[-0.025em] text-foreground">
                    {currentRole.heading}
                  </h3>
                  <p className="text-[14.5px] leading-relaxed text-muted-foreground">
                    {currentRole.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSignInOpen(true)}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-y-0">
                {currentRole.items.map((item, idx) => (
                  <div
                    key={item.title}
                    className={cn(
                      'px-6 py-6 sm:px-8',
                      idx % 2 === 1 && 'sm:border-l sm:border-border',
                      idx >= 2 && 'sm:border-t sm:border-border'
                    )}
                  >
                    <p className="text-[15px] font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Spacious Editorial Feature Splits */}
        <section id="features" className="border-t border-border bg-background">
          <div className="mx-auto max-w-[1200px] space-y-24 px-6 py-24 sm:space-y-32 sm:px-8 sm:py-32">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="overflow-hidden rounded-2xl bg-secondary lg:col-span-7">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={readingRoom}
                    alt="Students studying together inside a bright contemporary library"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="space-y-5 lg:col-span-5">
                <p className="text-[13px] font-medium text-brass">Classes &amp; coursework</p>
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground">
                  Join classes and stay on top of every term.
                </h2>
                <p className="text-[15.5px] leading-[1.68] text-muted-foreground">
                  Attend scheduled live sessions, review study materials, submit assignments, and check notices directly in your browser without switching between apps.
                </p>
              </div>
            </div>

            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="order-2 space-y-5 lg:order-1 lg:col-span-5">
                <p className="text-[13px] font-medium text-brass">Privacy &amp; access</p>
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground">
                  Your records stay private to your account.
                </h2>
                <p className="text-[15.5px] leading-[1.68] text-muted-foreground">
                  Attendance, coursework, grades, and campus announcements are kept strictly behind sign-in and shown only to the people who need access. Install the app on your phone or laptop for quick access.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={openPWAInstallModal}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-[13.5px] font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    <Download className="h-4 w-4" />
                    <span>Install app</span>
                  </button>
                </div>
              </div>

              <div className="order-1 overflow-hidden rounded-2xl bg-secondary lg:order-2 lg:col-span-7">
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={libraryDesk}
                    alt="Clean study desk with laptop and notebook in morning light"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Public Programmes Index */}
        <section id="programmes" className="border-t border-border bg-secondary/50">
          <div className="mx-auto max-w-[1200px] px-6 py-20 sm:px-8 sm:py-28">
            <div className="max-w-xl space-y-2 pb-10">
              <p className="text-[13px] font-medium text-brass">Programmes</p>
              <h2 className="font-display text-[clamp(1.9rem,3.2vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">
                Undergraduate degrees
              </h2>
            </div>

            <div className="overflow-x-auto border-y border-border">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-[12.5px] font-medium text-muted-foreground">
                    <th className="py-4 pr-6 font-medium">Code</th>
                    <th className="py-4 pr-6 font-medium">Programme</th>
                    <th className="py-4 pr-6 font-medium">Department</th>
                    <th className="py-4 text-right font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PROGRAMMES.map((p) => (
                    <tr key={p.code} className="transition-colors hover:bg-card/70">
                      <td className="py-5 pr-6 font-mono text-[12.5px] font-medium text-brass">
                        {p.code}
                      </td>
                      <td className="py-5 pr-6 text-[15px] font-medium text-foreground">
                        {p.title}
                      </td>
                      <td className="py-5 pr-6 text-[14px] text-muted-foreground">{p.dept}</td>
                      <td className="py-5 text-right text-[14px] text-muted-foreground">{p.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Closing Call to Action */}
        <section className="bg-[#09090B] text-white">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-6 py-20 sm:px-8 sm:py-24 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-3">
              <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-white">
                Access your college portal.
              </h2>
              <p className="text-[16px] leading-relaxed text-zinc-400">
                Sign in with your issued account credentials to view your schedule and coursework.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSignInOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-[14px] font-medium text-zinc-950 transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/signup"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <span>Request access</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ & Minimal Footer */}
        <footer id="faq" className="border-t border-border bg-background">
          <div className="mx-auto max-w-[1200px] px-6 py-20 sm:px-8 sm:py-24">
            <div className="grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="mb-6 font-display text-[22px] font-semibold tracking-[-0.025em] text-foreground">
                  Frequently asked questions
                </h2>
                <div className="divide-y divide-border border-y border-border">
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
                          <span className="text-[15px] font-medium text-foreground">
                            {faq.q}
                          </span>
                          <span className="shrink-0 text-muted-foreground">
                            {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                          </span>
                        </button>
                        {isOpen && (
                          <p className="max-w-xl pb-5 text-[14.5px] leading-relaxed text-muted-foreground">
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
                  <BrandLogo size="md" />
                  <p className="max-w-sm text-[14px] leading-relaxed text-muted-foreground">
                    K.E.S. Shroff College of Arts &amp; Commerce, Bhulabhai Desai Road, Kandivali West, Mumbai — 400067.
                  </p>
                  <div className="pt-2">
                    <AppearanceMenu align="left" direction="up" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-[13px] text-muted-foreground">
                  <span>© {new Date().getFullYear()} K.E.S. Shroff College</span>
                  <Link to="/login" className="transition-colors hover:text-foreground">
                    Sign in
                  </Link>
                  <button
                    type="button"
                    onClick={openPWAInstallModal}
                    className="transition-colors hover:text-foreground"
                  >
                    Install app
                  </button>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </main>

      <SignInModal open={signInOpen} onClose={() => setSignInOpen(false)} />
    </div>
  );
}
