import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, FolderOpen } from 'lucide-react';
import { DashboardHero, PanelCard } from '@/components/dashboard/DashboardPrimitives';

const SUBJECT_LINKS = [
  {
    title: 'My Assigned Subjects',
    description: 'View syllabus codes, credit allocations, courses, and semesters.',
    to: '/teacher/my-subjects',
    icon: BookOpen,
  },
  {
    title: 'Shared Resources',
    description: 'Publish reading lists, notes, and lab manuals by subject.',
    to: '/teacher/resources',
    icon: FolderOpen,
  },
  {
    title: 'Assignments',
    description: 'Draft coursework and evaluate learner submissions per subject.',
    to: '/teacher/assignments',
    icon: FileText,
  },
];

export default function SubjectsPage() {
  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Curriculum index"
        title="Subject Management"
        description="Manage subjects and course content across your assigned teaching load."
      />

      <PanelCard
        title="Curriculum Workspace"
        subtitle="Navigate directly to your subject folios, materials, and assessments."
      >
        <div className="grid divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {SUBJECT_LINKS.map((item) => (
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
