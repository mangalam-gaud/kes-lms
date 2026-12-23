import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import seminarHallPhoto from '@/assets/images/seminar-hall.jpg';

export default function AuthLayout() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="grid min-h-screen bg-background text-foreground font-sans lg:grid-cols-12">
      {/* Left Auth Form Column */}
      <div className="flex flex-col justify-between bg-card px-6 py-6 sm:px-10 lg:col-span-6 lg:border-r lg:border-border xl:col-span-5">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <Link to="/" className="transition-opacity hover:opacity-80">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <AppearanceMenu align="right" compact />
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[400px] flex-1 items-center py-10">
          <div className="w-full animate-fade-up">
            <Outlet />
          </div>
        </main>

        <footer className="flex items-center justify-between border-t border-border pt-4 text-[12px] text-muted-foreground">
          <span>© {new Date().getFullYear()} K.E.S. Shroff College</span>
          <span>Kandivali West</span>
        </footer>
      </div>

      {/* Right Contemporary Architectural Showcase Column */}
      <div className="relative hidden overflow-hidden bg-[#09090B] lg:col-span-6 lg:block xl:col-span-7">
        {!imgFailed && (
          <img
            src={seminarHallPhoto}
            alt="Minimalist daylight seminar room at K.E.S. Shroff College"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center justify-between border-b border-white/20 pb-4 text-[12.5px] font-medium text-white/85">
            <span>Academic Workspace</span>
            <span>Mumbai</span>
          </div>

          <div className="max-w-lg space-y-3">
            <h2 className="font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-white">
              Live classes, attendance, and coursework in one calm workspace.
            </h2>
            <p className="max-w-md text-[14.5px] leading-relaxed text-white/75">
              Sign in with your college credentials to access your timetable, live classes, and semester records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
