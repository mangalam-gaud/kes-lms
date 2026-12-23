import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed';
import { cn } from '@/lib/utils';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import DashboardWalkthrough from '../components/dashboard/DashboardWalkthrough';
import PageLoader from '../components/common/PageLoader';

export default function TeacherLayout() {
  const { user, isAuthenticated, isLoading, isInitialized } = useAuth();
  const location = useLocation();
  const sidebarCollapsed = useSidebarCollapsed();

  if (isLoading || !isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoader message="Loading faculty dashboard…" />
      </div>
    );
  }

  if (!isAuthenticated || !user?.role) return <Navigate to="/login" replace />;
  if (user.role !== 'TEACHER') {
    const target =
      user.role === 'ADMIN'
        ? '/admin/dashboard'
        : user.role === 'STUDENT'
          ? '/student/dashboard'
          : '/login';
    return <Navigate to={target} replace />;
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-background">
      <Sidebar />
      <div className={cn('min-w-0 transition-[padding-left] duration-200', sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-60')}>
        <Header />
        <main className="mx-auto min-w-0 max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-[4.75rem] sm:pt-20 lg:pt-[5.5rem] pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-12">
          {location.pathname === '/teacher/dashboard' && <DashboardWalkthrough role="TEACHER" />}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
