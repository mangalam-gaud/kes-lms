import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, FileText, Video } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';

export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-background text-foreground font-sans lg:grid-cols-12">
      {/* Left Sign-In Form Column */}
      <div className="relative flex flex-col justify-between px-6 py-6 sm:px-10 lg:col-span-6 xl:col-span-5">
        <header className="relative z-30 flex items-center justify-between gap-4">
          <Link to="/" className="transition-opacity hover:opacity-80">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <AppearanceMenu align="right" compact />
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Link>
          </div>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-[400px] flex-1 items-center py-8">
          <div className="w-full animate-fade-up rounded-[22px] border border-border bg-card p-6 shadow-soft sm:p-7">
            <Outlet />
          </div>
        </main>

        <footer className="relative z-10 flex items-center justify-between text-[11.5px] text-muted-foreground">
          <span>© {new Date().getFullYear()} K.E.S. Shroff College</span>
          <span>Mumbai</span>
        </footer>
      </div>

      {/* Right Deep Forest GrassBridge-Style Workspace Preview Column */}
      <div className="relative hidden flex-col justify-center overflow-hidden bg-[#032E1C] p-12 text-white lg:col-span-6 lg:flex xl:col-span-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_70%_20%,rgba(22,172,118,0.22),transparent_72%)]"
        />
        <div className="relative mx-auto w-full max-w-md space-y-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D7F4B2]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D7F4B2]" />
              <span>Campus Portal</span>
            </span>
            <h2 className="mt-4 text-[30px] font-semibold leading-tight tracking-[-0.03em] text-white">
              One workspace for the entire semester.
            </h2>
            <p className="mt-2.5 text-[14.5px] text-[#C5CBC7]">
              Sign in with your college account to open your timetable, classes, attendance, and assessments.
            </p>
          </div>

          <div className="divide-y divide-white/10 overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.06] backdrop-blur-md">
            {[
              { icon: Calendar, title: 'Daily timetable', meta: 'Rooms, labs & schedule updates' },
              { icon: Video, title: 'Live classrooms', meta: 'Online lectures & recordings' },
              { icon: CheckCircle2, title: 'Attendance standing', meta: 'Automatic 75% eligibility check' },
              { icon: FileText, title: 'Internal assessments', meta: 'Timed tests with automatic save' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D7F4B2] text-[#032E1C]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-white">{item.title}</p>
                    <p className="text-[12.5px] text-[#C5CBC7]">{item.meta}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
