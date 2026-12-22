import { useParams, Navigate } from 'react-router-dom';
import LiveClassroom from '../../components/classroom/LiveClassroom';

interface ClassroomPageProps {
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
}

const BACK_PATHS: Record<ClassroomPageProps['role'], string> = {
  ADMIN: '/admin/live-classes',
  TEACHER: '/teacher/live',
  STUDENT: '/student/live',
};

export default function ClassroomPage({ role }: ClassroomPageProps) {
  const { id } = useParams<{ id: string }>();
  const backPath = BACK_PATHS[role];

  if (!id) {
    return <Navigate to={backPath} replace />;
  }

  return <LiveClassroom lectureId={id} backPath={backPath} />;
}
