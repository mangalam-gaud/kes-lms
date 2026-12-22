import { Link } from 'react-router-dom';
import { LogOut, Settings, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { getInitials } from '../../lib/utils';

export default function ProfilePage() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const fullName = `${user.profile.firstName || ''} ${user.profile.lastName || ''}`.trim() || user.username;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review your campus account details and preferences.
          </p>
        </div>

        <Link
          to="/student/settings"
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg border border-border bg-secondary px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-accent whitespace-nowrap"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Settings</span>
        </Link>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="h-12 w-12 shrink-0 sm:h-14 sm:w-14">
              <AvatarImage src={user.profile.imageUrl} />
              <AvatarFallback className="bg-primary text-primary-foreground text-base font-semibold">
                {getInitials(user.profile?.firstName, user.profile?.lastName, user.username)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-0.5">
              <h2 className="truncate font-display text-lg font-medium text-foreground sm:text-xl">{fullName}</h2>
              <p className="truncate text-sm text-muted-foreground">
                Student · <span className="font-mono text-xs">{user.username}</span>
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await logout();
            }}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Account Details</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {[
              { label: 'Full name', value: fullName },
              { label: 'Institute ID', value: user.username, mono: true },
              { label: 'Email', value: user.email || 'Managed by campus office' },
              { label: 'Role', value: 'Student' },
            ].map((row) => (
              <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm sm:gap-4 sm:px-6 sm:py-3.5">
                <span className="shrink-0 text-muted-foreground">{row.label}</span>
                <span className={row.mono ? 'break-all text-right font-mono text-xs text-foreground' : 'break-all text-right text-foreground'}>
                  {row.value}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Quick Links</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {[
              { label: 'Weekly timetable', href: '/student/timetable' },
              { label: 'Attendance summary', href: '/student/attendance' },
              { label: 'Assignments & feedback', href: '/student/assignments' },
              { label: 'Exam results', href: '/student/results' },
            ].map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="flex items-center justify-between px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary/50 sm:px-6 sm:py-3.5"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        To switch to another account, sign out first and sign in with your other institute credentials.
      </p>
    </div>
  );
}
