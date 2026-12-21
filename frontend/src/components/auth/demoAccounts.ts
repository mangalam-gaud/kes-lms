export interface DemoAccount {
  id: string;
  shortName: string;
  roleLabel: string;
  subtitle: string;
  username: string;
  password: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'admin',
    shortName: 'Admin',
    roleLabel: 'Administrator',
    subtitle: 'Full campus',
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN',
  },
  {
    id: 'faculty',
    shortName: 'Nikhil',
    roleLabel: 'Faculty',
    subtitle: 'CS Dept',
    username: 'TCHCS001',
    password: 'teacher',
    role: 'TEACHER',
  },
  {
    id: 'student-aarav',
    shortName: 'Aarav',
    roleLabel: 'Student',
    subtitle: 'BCA · Sem 1',
    username: 'CS20240002',
    password: 'student',
    role: 'STUDENT',
  },
  {
    id: 'student-meera',
    shortName: 'Meera',
    roleLabel: 'Student',
    subtitle: 'BCA · Honors',
    username: 'CS20240003',
    password: 'student',
    role: 'STUDENT',
  },
];
