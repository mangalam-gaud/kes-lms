import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  ClipboardCheck,
  Download,
  Menu,
  Minus,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import SignInModal from '@/components/auth/SignInModal';
import QrScannerModal, { extractCredentialId } from '@/components/certificates/QrScannerModal';
import { openPWAInstallModal, useIsAppInstalled } from '@/components/PWAInstallPrompt';
import { cn } from '@/lib/utils';

type ShowcaseTab = 'timetable' | 'classroom' | 'attendance' | 'certificates';

const EASE = [0.22, 1, 0.36, 1] as const;

const SHOWCASE_TABS: Record<
  ShowcaseTab,
  {
    label: string;
    icon: typeof Calendar;
    headline: string;
    summary: string;
    highlights: string[];
    panelTitle: string;
    rows: Array<{ label: string; detail: string; badge: string }>;
  }
> = {
  timetable: {
    label: 'Timetables',
    icon: Calendar,
    headline: 'Division-wise schedules synced across every batch.',
    summary:
      'Students and faculty see daily lecture timings, classroom assignments, lab batches, and real-time substitutions in one place.',
    highlights: [
      'Automatic updates for room changes and holidays',
      'Clear separation between lectures and lab practicals',
      'Accessible on desktop and mobile devices',
    ],
    panelTitle: 'Daily Schedule Structure',
    rows: [
      { label: 'Morning Lecture Slot', detail: 'Subject code · Room assignment', badge: 'Scheduled' },
      { label: 'Practical Lab Batch', detail: 'Division split · Lab supervisor', badge: 'Lab' },
      { label: 'Online Session Link', detail: 'Direct classroom entry from timetable', badge: 'Live' },
    ],
  },
  classroom: {
    label: 'Live Classes',
    icon: Video,
    headline: 'Instant online classrooms with automatic recordings.',
    summary:
      'Join scheduled lectures directly from the portal without extra video apps, and replay recorded sessions before exams.',
    highlights: [
      'One-click join directly from the daily timetable',
      'Built-in class chat and attendance logging',
      'Recorded lectures archived cleanly by subject',
    ],
    panelTitle: 'Classroom Workflow',
    rows: [
      { label: 'Live Lecture Room', detail: 'Audio, video & screen sharing', badge: 'Active' },
      { label: 'Session Recording', detail: 'Archived under course resources', badge: 'Saved' },
      { label: 'Class Materials', detail: 'Notes and slides attached to session', badge: 'Ready' },
    ],
  },
  attendance: {
    label: 'Attendance & Exams',
    icon: ClipboardCheck,
    headline: '75% eligibility tracking and timed internal exams.',
    summary:
      'Subject attendance recalculates after every roll-call so students stay informed before university exam forms close.',
    highlights: [
      'Live tracking against the 75% attendance requirement',
      'Timed internal assessments with automatic answer saving',
      'Structured grade publishing and transcript records',
    ],
    panelTitle: 'Academic Standing',
    rows: [
      { label: 'Eligibility Threshold', detail: 'Calculated per subject & semester', badge: '75% Rule' },
      { label: 'Internal Assessments', detail: 'Countdown timer & autosave', badge: 'Protected' },
      { label: 'Grade Ledger', detail: 'Published results per cohort', badge: 'Verified' },
    ],
  },
  certificates: {
    label: 'Certificates',
    icon: Award,
    headline: 'Tamper-evident course certificates with QR verification.',
    summary:
      'Faculty upload official certificate formats and issue completion certificates with embedded QR codes anchored to a cryptographic ledger.',
    highlights: [
      'Custom PDF or image certificate format support',
      'Unique verification QR code stamped onto every PDF',
      'Instant public verification from the portal home page',
    ],
    panelTitle: 'Credential Lifecycle',
    rows: [
      { label: 'Format Upload', detail: 'Department certificate template', badge: 'Faculty' },
      { label: 'Ledger Anchor', detail: 'Cryptographic hash-chain record', badge: 'Chained' },
      { label: 'Public QR Check', detail: 'Camera scan or ID verification', badge: 'Instant' },
    ],
  },
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Schedules & Live Entry',
    desc: 'Every batch timetable updates in real time with one-click entry into scheduled online lectures and lab sessions.',
  },
  {
    num: '02',
    title: 'Attendance & Assessments',
    desc: 'Roll-call feeds directly into 75% subject eligibility alongside timed internal exams and structured grade ledgers.',
  },
  {
    num: '03',
    title: 'Verified Credentials',
    desc: 'Completed courses generate official certificates stamped with a unique QR code backed by a tamper-evident ledger.',
  },
] as const;

const PROGRAMMES = [
  { code: 'BCA', name: 'Bachelor of Computer Applications', dept: 'Computer Science', length: '3 yrs · 6 sems' },
  { code: 'B.SC. IT', name: 'B.Sc. Information Technology', dept: 'Information Systems', length: '3 yrs · 6 sems' },
  { code: 'B.SC. DS', name: 'B.Sc. Data Science & Analytics', dept: 'Quantitative Studies', length: '3 yrs · 6 sems' },
  { code: 'B.COM. H', name: 'B.Com. Honours (Finance & Accounting)', dept: 'Commerce', length: '3 yrs · 6 sems' },
] as const;

const FAQS = [
  {
    q: 'How do students and faculty get their sign-in credentials?',
    a: 'Accounts are issued by the college office for enrolled batches and faculty departments. New users can also submit an access request from the Request access page.',
  },
  {
    q: 'How can an employer or institute verify a course certificate?',
    a: 'Scan the QR code printed on the certificate or enter its Credential ID in the verification bar above to check authenticity and current status.',
  },
  {
    q: 'Is two-step account protection supported?',
    a: 'Yes. Any user can enable 6-digit authenticator verification and backup recovery codes from their Profile security settings.',
  },
  {
    q: 'Can I install the portal on my phone or laptop?',
    a: 'Yes. Use Install App in the navigation bar to pin the portal to your home screen or desktop.',
  },
] as const;

function EyebrowPill({ label, dark = false }: { label: string; dark?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]',
        dark
          ? 'border-white/15 bg-white/10 text-[#D7F4B2]'
          : 'border-[#D8DCD2] bg-white text-[#032E1C] dark:border-border dark:bg-card dark:text-[#D7F4B2]'
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          dark ? 'bg-[#D7F4B2]' : 'bg-[#16AC76]'
        )}
      />
      <span>{label}</span>
    </span>
  );
}

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [signInOpen, setSignInOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('timetable');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const isAppInstalled = useIsAppInstalled();

  const portalPath =
    isAuthenticated && user?.role ? `/${user.role.toLowerCase()}/dashboard` : null;

  const handleVerifySubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = extractCredentialId(verifyInput);
    if (id) navigate(`/verify/${encodeURIComponent(id)}`);
  };

  const scrollToVerify = () => {
    document.getElementById('verify-certificate')?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentTab = SHOWCASE_TABS[activeTab];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F5F6F0] text-[#14201A] dark:bg-background dark:text-foreground font-sans">
        {/* GRASSBRIDGE-STYLE FOREST HEADER */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#032E1C]/95 text-white backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
            <Link to="/" className="min-w-0 truncate transition-opacity hover:opacity-85">
              <BrandLogo size="sm" tone="light" />
            </Link>

            <nav className="hidden items-center gap-1 text-[13.5px] font-medium lg:flex">
              {[
                { href: '#platform', label: 'Platform' },
                { href: '#workflow', label: 'Workflow' },
                { href: '#verify-certificate', label: 'Verify' },
                { href: '#programmes', label: 'Programmes' },
                { href: '#faq', label: 'FAQ' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-[#D7F4B2] hover:text-[#032E1C]"
                >
                  {link.label}
                </a>
              ))}
              {!isAppInstalled && (
                <button
                  type="button"
                  onClick={openPWAInstallModal}
                  className="whitespace-nowrap rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-[#D7F4B2] hover:text-[#032E1C]"
                >
                  Install App
                </button>
              )}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <AppearanceMenu align="right" compact />
              {portalPath ? (
                <Link
                  to={portalPath}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-[#D7F4B2] pl-3.5 pr-1 text-[12.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] whitespace-nowrap sm:h-10 sm:gap-2.5 sm:pl-4 sm:pr-1.5 sm:text-[13px]"
                >
                  <span>Open portal</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="hidden h-9 items-center rounded-full px-3 text-[13px] font-medium text-white/80 transition-colors hover:text-white xl:inline-flex whitespace-nowrap"
                  >
                    Request access
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSignInOpen(true)}
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-[#D7F4B2] pl-3.5 pr-1 text-[12.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] whitespace-nowrap sm:h-10 sm:gap-2.5 sm:pl-4 sm:pr-1.5 sm:text-[13px]"
                  >
                    <span>Sign in</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-white/10 bg-[#032E1C] px-5 py-4 lg:hidden">
              <div className="flex flex-col gap-2 text-[14px] font-medium">
                <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  Platform
                </a>
                <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  Workflow
                </a>
                <a href="#verify-certificate" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  Verify Certificate
                </a>
                <a href="#programmes" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  Programmes
                </a>
                <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  FAQ
                </a>
                <Link to="/signup" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-white/85 hover:bg-white/10">
                  Request access
                </Link>
                {!isAppInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openPWAInstallModal();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[#D7F4B2] hover:bg-white/10"
                  >
                    <Download className="h-4 w-4" />
                    <span>Install App</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        <main className="flex-1">
          {/* DEEP FOREST HERO WITH ARCHITECTURAL ARCH LINEWORK */}
          <section className="relative overflow-hidden bg-[#032E1C] text-white">
            {/* Subtle radial emerald glow + curved architectural arch */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_60%_at_50%_0%,rgba(22,172,118,0.22),transparent_72%)]"
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 420"
              fill="none"
              className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-25"
            >
              <path
                d="M-60 420C220 150 510 60 720 60C930 60 1220 150 1500 420"
                stroke="#D7F4B2"
                strokeWidth="1.2"
              />
              <path
                d="M80 420C310 210 540 135 720 135C900 135 1130 210 1360 420"
                stroke="#16AC76"
                strokeWidth="1"
              />
            </svg>

            <div className="relative mx-auto max-w-5xl px-4 pt-12 pb-16 text-center sm:px-8 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <EyebrowPill label="K.E.S. Shroff College · Kandivali West, Mumbai" dark />

                <h1 className="mx-auto mt-5 max-w-4xl text-[clamp(2.05rem,5.2vw,4.15rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:mt-6">
                  One academic workspace for your entire campus.
                </h1>

                <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[#C5CBC7] sm:mt-5 sm:text-[17px]">
                  Daily timetables, live classes, 75% attendance eligibility, timed internal exams, and verifiable course certificates in one unified portal.
                </p>

                <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                  {portalPath ? (
                    <Link
                      to={portalPath}
                      className="inline-flex h-12 items-center justify-between gap-3 rounded-full bg-[#D7F4B2] pl-6 pr-2 text-[14.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] sm:justify-center"
                    >
                      <span>Open workspace</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSignInOpen(true)}
                      className="inline-flex h-12 items-center justify-between gap-3 rounded-full bg-[#D7F4B2] pl-6 pr-2 text-[14.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] sm:justify-center"
                    >
                      <span>Sign in to portal</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={scrollToVerify}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-6 text-[14.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15"
                  >
                    <QrCode className="h-4 w-4 text-[#D7F4B2]" />
                    <span>Verify certificate</span>
                  </button>
                </div>

                {/* Frosted Role & Capability Strip */}
                <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-2.5 sm:mt-14 sm:gap-3 lg:grid-cols-4">
                  {[
                    { icon: Calendar, label: 'Timetables' },
                    { icon: Video, label: 'Live Classes' },
                    { icon: ClipboardCheck, label: '75% Attendance' },
                    { icon: Award, label: 'QR Credentials' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-[12.5px] font-medium text-white/90 backdrop-blur-md sm:gap-2.5 sm:px-4 sm:py-3 sm:text-[13px]"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#D7F4B2]" />
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </section>

          {/* WARM SAGE-CREAM BENTO PLATFORM SHOWCASE (GRASSBRIDGE SEGMENTED SWITCHER) */}
          <section id="platform" className="bg-[#F5F6F0] py-14 dark:bg-background sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-xl">
                  <EyebrowPill label="Platform Modules" />
                  <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[#14201A] dark:text-foreground sm:text-[34px]">
                    Built for everyday academic operations
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="Platform capabilities"
                  className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-[#D8DCD2] bg-white p-1.5 dark:border-border dark:bg-card sm:inline-flex sm:w-auto sm:rounded-full"
                >
                  {(Object.keys(SHOWCASE_TABS) as ShowcaseTab[]).map((key) => {
                    const active = activeTab === key;
                    return (
                      <button
                        key={key}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setActiveTab(key)}
                        className={cn(
                          'relative rounded-xl px-3 py-2 text-center text-[12.5px] font-semibold transition-colors whitespace-nowrap sm:rounded-full sm:px-4 sm:py-1.5',
                          active ? 'text-[#D7F4B2]' : 'text-[#53615A] hover:text-[#14201A] dark:text-muted-foreground dark:hover:text-foreground'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="platform-tab-pill"
                            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-[#032E1C] sm:rounded-full"
                          />
                        )}
                        <span className={cn('relative z-10', active && 'text-[#D7F4B2]')}>
                          {SHOWCASE_TABS[key].label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="mt-8 grid gap-5 sm:gap-6 lg:grid-cols-12"
                >
                  {/* Light Elevated Bento Card */}
                  <div className="flex flex-col justify-between rounded-[20px] border border-[#D8DCD2] bg-white p-5 shadow-soft dark:border-border dark:bg-card sm:rounded-[22px] sm:p-7 lg:col-span-6 lg:p-9">
                    <div>
                      <h3 className="text-[20px] font-semibold leading-snug tracking-[-0.025em] text-[#14201A] dark:text-foreground sm:text-[23px]">
                        {currentTab.headline}
                      </h3>
                      <p className="mt-3 text-[14.5px] leading-relaxed text-[#53615A] dark:text-muted-foreground sm:text-[15px]">
                        {currentTab.summary}
                      </p>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-[#E6EAE0] pt-5 dark:border-border sm:mt-7 sm:pt-6">
                      {currentTab.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-[13.5px] text-[#14201A] dark:text-foreground sm:text-[14px]">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#D7F4B2] text-[#032E1C]">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* GrassBridge Deep Forest Bento Card */}
                  <div className="flex flex-col justify-between rounded-[20px] bg-[#032E1C] p-5 text-white sm:rounded-[22px] sm:p-7 lg:col-span-6 lg:p-9">
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                      <span className="text-[13.5px] font-semibold text-white sm:text-[14px]">
                        {currentTab.panelTitle}
                      </span>
                      <span className="shrink-0 rounded-full bg-white/10 px-3 py-0.5 text-[11.5px] font-medium text-[#D7F4B2]">
                        Role-scoped
                      </span>
                    </div>

                    <div className="mt-3 divide-y divide-white/10 sm:mt-4">
                      {currentTab.rows.map((row, idx) => {
                        const Icon = currentTab.icon;
                        return (
                          <div key={row.label} className="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap sm:gap-4 sm:py-4">
                            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-3.5">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D7F4B2] text-[#032E1C]">
                                {idx === 0 ? (
                                  <Icon className="h-4 w-4" />
                                ) : (
                                  <span className="font-mono text-[12px] font-bold">0{idx + 1}</span>
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-medium text-white sm:text-[14.5px]">{row.label}</p>
                                <p className="truncate text-[12px] text-[#C5CBC7] sm:text-[12.5px]">{row.detail}</p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#D7F4B2] whitespace-nowrap sm:text-[11.5px]">
                              {row.badge}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* GLACIS-INSPIRED SOFT SAGE 3-STEP WORKFLOW STRIP */}
          <section id="workflow" className="border-y border-[#D8DCD2] bg-[#DDE5D3] py-14 dark:border-border dark:bg-secondary/40 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-xl">
                <EyebrowPill label="How It Works" />
                <h2 className="mt-4 text-[26px] font-semibold tracking-[-0.03em] text-[#14201A] dark:text-foreground sm:text-[34px]">
                  Structured from first lecture to final credential
                </h2>
              </div>

              <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 md:grid-cols-3">
                {WORKFLOW_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="flex flex-col justify-between rounded-[20px] border border-[#D8DCD2] bg-[#F7F5F0] p-6 dark:border-border dark:bg-card sm:p-7"
                  >
                    <div>
                      <span className="font-serif text-[34px] font-normal leading-none text-[#032E1C] dark:text-[#D7F4B2]">
                        {step.num}
                      </span>
                      <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-[#14201A] dark:text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-relaxed text-[#53615A] dark:text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* DEEP FOREST CERTIFICATE VERIFICATION BAND */}
          <section
            id="verify-certificate"
            className="relative overflow-hidden bg-[#032E1C] text-white"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_90%_at_90%_50%,rgba(22,172,118,0.20),transparent_70%)]"
            />
            <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:flex-row lg:items-center lg:justify-between lg:px-8">
              <div className="max-w-md space-y-3">
                <EyebrowPill label="Credential Verification" dark />
                <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-white sm:text-[28px]">
                  Verify a course certificate
                </h2>
                <p className="text-[14px] leading-relaxed text-[#C5CBC7] sm:text-[14.5px]">
                  Scan a certificate QR code or enter its Credential ID to validate the cryptographic ledger record instantly.
                </p>
              </div>

              <form
                onSubmit={handleVerifySubmit}
                className="flex w-full max-w-xl flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="Enter certificate ID or link"
                    className="h-12 w-full rounded-full border border-white/15 bg-white/10 pl-11 pr-4 text-[13.5px] text-white placeholder:text-white/50 focus:border-[#D7F4B2] focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setScannerOpen(true)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-white/15 whitespace-nowrap sm:flex-none"
                  >
                    <QrCode className="h-4 w-4 text-[#D7F4B2]" />
                    <span>Scan QR</span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#D7F4B2] pl-5 pr-2 text-[13.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] whitespace-nowrap sm:flex-none"
                  >
                    <span>Verify</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* UNDERGRADUATE PROGRAMMES INDEX */}
          <section id="programmes" className="bg-[#F5F6F0] py-14 dark:bg-background sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <EyebrowPill label="Academic Catalog" />
                  <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.025em] text-[#14201A] dark:text-foreground sm:text-[26px]">
                    Undergraduate programmes
                  </h2>
                </div>
                <span className="text-[13px] font-medium text-[#53615A] dark:text-muted-foreground">
                  University of Mumbai affiliated
                </span>
              </div>

              <div className="mt-6 divide-y divide-[#E6EAE0] overflow-hidden rounded-[20px] border border-[#D8DCD2] bg-white dark:divide-border dark:border-border dark:bg-card sm:mt-7">
                {PROGRAMMES.map((p) => (
                  <div
                    key={p.code}
                    className="grid grid-cols-1 gap-2 px-5 py-4 transition-colors hover:bg-[#F5F6F0]/70 dark:hover:bg-secondary/40 sm:px-6 sm:py-5 md:grid-cols-12 md:items-center md:gap-4"
                  >
                    <div className="flex items-center justify-between md:col-span-2">
                      <span className="inline-flex min-w-[88px] items-center justify-center rounded-full bg-[#D7F4B2] px-3 py-1 font-mono text-[11.5px] font-semibold text-[#032E1C]">
                        {p.code}
                      </span>
                      <span className="text-[12.5px] font-medium text-[#53615A] dark:text-muted-foreground md:hidden">
                        {p.length}
                      </span>
                    </div>
                    <span className="text-[14.5px] font-medium text-[#14201A] dark:text-foreground sm:text-[15px] md:col-span-5">
                      {p.name}
                    </span>
                    <span className="text-[13px] text-[#53615A] dark:text-muted-foreground sm:text-[13.5px] md:col-span-3">
                      {p.dept}
                    </span>
                    <span className="hidden text-[13px] font-medium text-[#53615A] dark:text-muted-foreground md:col-span-2 md:block md:text-right">
                      {p.length}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* FAQ SECTION */}
          <section id="faq" className="border-t border-[#D8DCD2] bg-[#F7F5F0] py-14 dark:border-border dark:bg-secondary/30 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
                <div className="lg:col-span-4">
                  <EyebrowPill label="Support" />
                  <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.025em] text-[#14201A] dark:text-foreground sm:text-[26px]">
                    Frequently asked questions
                  </h2>
                  <p className="mt-2.5 text-[14px] text-[#53615A] dark:text-muted-foreground sm:text-[14.5px]">
                    Quick answers for students, faculty, and external certificate verifiers.
                  </p>
                </div>

                <div className="divide-y divide-[#D8DCD2] rounded-[20px] border border-[#D8DCD2] bg-white px-5 dark:divide-border dark:border-border dark:bg-card sm:px-6 lg:col-span-8">
                  {FAQS.map((item, idx) => {
                    const open = openFaq === idx;
                    return (
                      <div key={item.q}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(open ? -1 : idx)}
                          aria-expanded={open}
                          className="flex w-full items-center justify-between gap-4 py-5 text-left"
                        >
                          <span className="text-[15px] font-semibold text-[#14201A] dark:text-foreground">
                            {item.q}
                          </span>
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                              open
                                ? 'bg-[#032E1C] text-[#D7F4B2]'
                                : 'border border-[#D8DCD2] bg-[#F5F6F0] text-[#14201A] dark:border-border dark:bg-secondary dark:text-foreground'
                            )}
                          >
                            {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: EASE }}
                              className="overflow-hidden"
                            >
                              <p className="pb-5 text-[14px] leading-relaxed text-[#53615A] dark:text-muted-foreground">
                                {item.a}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* CLOSING FOREST CTA CARD */}
          <section className="bg-[#F5F6F0] pb-14 pt-2 dark:bg-background sm:pb-16 sm:pt-4">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-6 rounded-[20px] bg-[#032E1C] p-6 text-white sm:rounded-[24px] sm:p-10 lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[28px]">
                    Ready to open your workspace?
                  </h2>
                  <p className="mt-1.5 text-[14px] text-[#C5CBC7] sm:text-[14.5px]">
                    {isAppInstalled
                      ? 'Launch your department portal directly from your installed app.'
                      : 'Sign in with your college account or install the portal to your device.'}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                  {portalPath ? (
                    <Link
                      to={portalPath}
                      className="inline-flex h-11 items-center justify-between gap-2.5 rounded-full bg-[#D7F4B2] pl-5 pr-1.5 text-[13.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] sm:justify-center"
                    >
                      <span>Open workspace</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSignInOpen(true)}
                      className="inline-flex h-11 items-center justify-between gap-2.5 rounded-full bg-[#D7F4B2] pl-5 pr-1.5 text-[13.5px] font-semibold text-[#032E1C] transition-transform hover:scale-[1.02] sm:justify-center"
                    >
                      <span>Sign in</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#032E1C] text-[#D7F4B2]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  )}
                  {!isAppInstalled && (
                    <button
                      type="button"
                      onClick={openPWAInstallModal}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-white/15"
                    >
                      <Download className="h-4 w-4 text-[#D7F4B2]" />
                      <span>Install App</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-[#D8DCD2] bg-[#F5F6F0] dark:border-border dark:bg-background">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-[12.5px] text-[#53615A] dark:text-muted-foreground sm:flex-row sm:items-center sm:px-6 sm:py-7 lg:px-8">
            <BrandLogo size="sm" subtitle="Kandivali West, Mumbai" />
            <p>© {new Date().getFullYear()} K.E.S. Shroff College of Arts &amp; Commerce</p>
          </div>
        </footer>

        <SignInModal open={signInOpen} onClose={() => setSignInOpen(false)} />
        <QrScannerModal
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onDetected={(id) => {
            setScannerOpen(false);
            navigate(`/verify/${encodeURIComponent(id)}`);
          }}
        />
      </div>
    </MotionConfig>
  );
}
