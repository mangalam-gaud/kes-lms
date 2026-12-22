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
      {/* Left Auth Form Column — Warm Cotton Paper */}
      <div className="flex flex-col justify-between bg-card px-6 py-6 sm:px-10 lg:col-span-6 lg:border-r lg:border-border xl:col-span-5">
        <header className="flex items-center justify-between gap-4 border-b border-border/70 pb-4">
          <Link to="/" className="transition-opacity hover:opacity-80">
            <BrandLogo size="sm" subtitle="Mumbai" />
          </Link>

          <div className="flex items-center gap-2">
            <AppearanceMenu align="right" compact />
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border bg-background px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[390px] flex-1 items-center py-10">
          <div className="w-full animate-fade-up">
            <Outlet />
          </div>
        </main>

        <footer className="flex items-center justify-between border-t border-border/70 pt-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
          <span>© {new Date().getFullYear()} K.E.S. Shroff</span>
          <span>Kandivali West</span>
        </footer>
      </div>

      {/* Right Editorial Architectural Column */}
      <div className="relative hidden overflow-hidden bg-pine-900 lg:col-span-6 lg:block xl:col-span-7">
        {!imgFailed && (
          <img
            src={seminarHallPhoto}
            alt="Sunlit arched seminar room at K.E.S. Shroff College"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071a14]/90 via-[#071a14]/35 to-[#071a14]/25" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-[#F6F2EA]">
          <div className="flex items-center justify-between border-b border-[#F6F2EA]/20 pb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F6F2EA]/80">
            <span>Academic Reading Room</span>
            <span className="text-[#D4A85A]">Term 2025–2026</span>
          </div>

          <div className="max-w-lg space-y-5">
            <img
              src="/brand-crest.jpg"
              alt="K.E.S. Shroff College Crest"
              className="h-16 w-16 rounded-sm border border-[#C69749]/50 object-cover"
            />
            <blockquote className="font-display text-[34px] font-normal leading-[1.15] tracking-[-0.02em] text-[#F6F2EA]">
              A quiet desk for <em className="italic text-[#D4A85A]">live lectures</em>, daily registers, coursework, and examinations.
            </blockquote>
            <p className="max-w-md text-[14px] leading-relaxed text-[#F6F2EA]/75">
              Sign in with your college credentials to access your department timetable, live classrooms, and official semester transcripts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
