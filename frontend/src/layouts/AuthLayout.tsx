import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import studentsLibrary from '@/assets/images/students_library_collab_1797770975242.webp';

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-[#FAF9F6] text-[#0E1F3D] font-sans lg:grid-cols-12 selection:bg-[#0E1F3D] selection:text-white">
      {/* Left column: refined academic auth sheet */}
      <div className="relative flex flex-col justify-between bg-white px-5 py-6 sm:px-10 lg:col-span-6 lg:border-r lg:border-[#E4E2DC] xl:col-span-5">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0E1F3D] via-[#1D4ED8] to-[#C9A24B]" />

        <header className="flex items-center justify-between pt-1">
          <Link to="/" className="transition-opacity hover:opacity-85">
            <BrandLogo size="sm" tone="dark" subtitle="K.E.S. Shroff College" />
          </Link>

          <Link
            to="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] px-3 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F1EFE9] hover:text-[#0E1F3D] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 items-center py-10">
          <div className="w-full">
            <Outlet />
          </div>
        </main>

        <footer className="text-xs text-[#64748B]">
          © {new Date().getFullYear()} K.E.S. Shroff College · Mumbai
        </footer>
      </div>

      {/* Right column: editorial higher-education photography */}
      <div className="relative hidden overflow-hidden bg-[#0E1F3D] lg:col-span-6 lg:block xl:col-span-7">
        <img
          src={studentsLibrary}
          alt="University students collaborating in a sunlit reading hall"
          width={1200}
          height={670}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover object-[50%_40%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E1F3D]/85 via-[#0E1F3D]/25 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 space-y-3 text-white">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[#D4AF5A]" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C97B]">
              Academic Term 2025–2026
            </span>
          </div>
          <p className="max-w-lg font-serif text-3xl font-medium leading-tight tracking-[-0.02em]">
            Where academic clarity meets everyday momentum.
          </p>
          <p className="max-w-md text-sm text-white/80">
            Official digital learning portal for K.E.S. Shroff College students, faculty, and academic administration.
          </p>
        </div>
      </div>
    </div>
  );
}
