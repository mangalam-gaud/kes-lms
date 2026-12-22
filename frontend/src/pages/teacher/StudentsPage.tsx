import { Link } from 'react-router-dom';
import { ArrowRight, Users, Layers, ClipboardCheck } from 'lucide-react';
import { DashboardHero, PanelCard } from '@/components/dashboard/DashboardPrimitives';

const ROSTER_LINKS = [
  {
    title: 'My Assigned Batches',
    description: 'Inspect cohorts assigned directly to your teaching profile.',
    to: '/teacher/my-batches',
    icon: Layers,
  },
  {
    title: 'Attendance Records',
    description: 'Review student presence logs, scores, and export reports.',
    to: '/teacher/attendance',
    icon: ClipboardCheck,
  },
  {
    title: 'Cohort Overview',
    description: 'View enrolled student counts and subject allocations per batch.',
    to: '/teacher/batches',
    icon: Users,
  },
];

export default function StudentsPage() {
  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Faculty register"
        title="Student Management"
        description="Manage and view all enrolled students across your assigned cohorts."
      />

      <PanelCard
        title="Cohort Directory Access"
        subtitle="Learner rosters are organized by assigned batch and attendance ledger."
      >
        <div className="grid divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {ROSTER_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-secondary/60"
            >
              <div className="space-y-2">
                <item.icon className="h-4 w-4 text-brass transition-colors group-hover:text-primary" />
                <h3 className="font-display text-[17px] font-medium text-foreground">{item.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-primary">
                <span>Open</span>
                <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
