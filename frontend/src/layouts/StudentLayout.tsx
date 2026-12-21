import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed';
import { cn } from '@/lib/utils';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import DashboardWalkthrough from '../components/dashboard/DashboardWalkthrough';

export default function StudentLayout() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const sidebarCollapsed = useSidebarCollapsed();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'STUDENT') {
    return <Navigate to={`/${user?.role.toLowerCase()}/dashboard`} replace />;
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-background">
      <Sidebar />
      <div className={cn('min-w-0 transition-all duration-200', sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
        <Header />
        <main className="min-w-0 px-3.5 sm:px-6 lg:px-8 pt-[4.5rem] sm:pt-20 lg:pt-24 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-10">
          {location.pathname === '/student/dashboard' && <DashboardWalkthrough role="STUDENT" />}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
