import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import seminarRoomPhoto from '@/assets/images/seminar_room_daylight_1797938017570.jpg';

export default function AuthLayout() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="grid min-h-screen bg-background text-foreground font-sans lg:grid-cols-12 selection:bg-primary selection:text-primary-foreground">
      {/* Left Auth Form Column */}
      <div className="flex flex-col justify-between bg-card px-6 py-6 sm:px-10 lg:col-span-6 lg:border-r lg:border-border xl:col-span-5">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="transition-opacity hover:opacity-80">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <AppearanceMenu align="right" compact />
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[400px] flex-1 items-center py-10">
          <div className="w-full">
            <Outlet />
          </div>
        </main>

        <footer className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} K.E.S. Shroff College · Kandivali West, Mumbai
        </footer>
      </div>

      {/* Right Full-Bleed Collegiate Architecture Column */}
      <div className="relative hidden overflow-hidden bg-brand-900 lg:col-span-6 lg:block xl:col-span-7">
        {!imgFailed ? (
          <img
            src={seminarRoomPhoto}
            alt="Sunlit university seminar room at K.E.S. Shroff College"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-800 to-brand-950 p-12 text-white">
            <BookOpen className="h-12 w-12 opacity-60" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center justify-between text-xs text-white/80">
            <span className="font-medium">K.E.S. Shroff Academic Portal</span>
            <span className="font-mono">2025–2026</span>
          </div>

          <div className="max-w-lg space-y-3">
            <h2 className="font-display text-[32px] font-semibold leading-[1.14] tracking-[-0.025em] text-white">
              One workspace for classes, attendance, coursework, and exams.
            </h2>
            <p className="text-[14.5px] leading-relaxed text-white/80">
              Sign in with your college username to open your department timetable, live classroom rooms, and semester records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
