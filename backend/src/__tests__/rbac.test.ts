import { Request, Response, NextFunction } from 'express';
import {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  getPermissionsForRole,
  hasPermission,
  hasAllPermissions,
} from '../config/rbac';

const mockUserFindUnique = jest.fn();
const mockUserFindFirst = jest.fn();
const mockUserUpdate = jest.fn();
const mockTeacherUpdate = jest.fn();
const mockStudentUpdate = jest.fn();
const mockTransaction = jest.fn();

jest.mock('../config/database', () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: (...args: unknown[]) => mockUserFindFirst(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    teacherProfile: {
      update: (...args: unknown[]) => mockTeacherUpdate(...args),
    },
    studentProfile: {
      update: (...args: unknown[]) => mockStudentUpdate(...args),
    },
    $transaction: (fn: (tx: unknown) => Promise<unknown>) => mockTransaction(fn),
  },
}));

jest.mock('../middleware/upload', () => ({
  getFileUrl: (category: string, filename: string) => `/uploads/${category}/${filename}`,
  deleteFile: jest.fn(),
  imageUpload: { single: () => (_req: unknown, _res: unknown, next: () => void) => next() },
}));

import { authenticate, authorize, requirePermission } from '../middleware/auth';
import { deleteFile } from '../middleware/upload';
import { generateAccessToken } from '../utils/jwt';
import { ProfileService } from '../modules/profile/profile.service';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: Record<string, unknown> };
}

describe('RBAC configuration invariants', () => {
  const allDefinedPermissions = new Set<string>(Object.values(PERMISSIONS));

  it('defines unique, valid permissions for every role', () => {
    for (const role of ROLES) {
      const perms = ROLE_PERMISSIONS[role];
      expect(perms.length).toBeGreaterThan(0);
      expect(new Set(perms).size).toBe(perms.length);
      for (const perm of perms) {
        expect(allDefinedPermissions.has(perm)).toBe(true);
      }
    }
  });

  it('enforces least-privilege separation across ADMIN, TEACHER, and STUDENT', () => {
    expect(hasPermission('ADMIN', PERMISSIONS.AI_PROVIDERS_MANAGE)).toBe(true);
    expect(hasPermission('ADMIN', PERMISSIONS.BACKUPS_MANAGE)).toBe(true);
    expect(hasPermission('ADMIN', PERMISSIONS.SECURITY_LOGS_ALL)).toBe(true);
    expect(hasPermission('ADMIN', PERMISSIONS.ASSIGNMENTS_SUBMIT)).toBe(false);
    expect(hasPermission('ADMIN', PERMISSIONS.EXAMS_TAKE)).toBe(false);
    expect(hasPermission('ADMIN', PERMISSIONS.ATTENDANCE_SELF)).toBe(false);

    for (const forbiddenForTeacher of [
      PERMISSIONS.AI_PROVIDERS_MANAGE,
      PERMISSIONS.BACKUPS_MANAGE,
      PERMISSIONS.SYSTEM_MANAGE,
      PERMISSIONS.INSTITUTE_MANAGE,
      PERMISSIONS.SECURITY_LOGS_ALL,
      PERMISSIONS.STUDENTS_DELETE,
      PERMISSIONS.TEACHERS_CREATE,
      PERMISSIONS.TEACHERS_DELETE,
    ]) {
      expect(hasPermission('TEACHER', forbiddenForTeacher)).toBe(false);
    }

    for (const forbiddenForStudent of [
      PERMISSIONS.USERS_MANAGE,
      PERMISSIONS.STUDENTS_READ,
      PERMISSIONS.STUDENTS_DELETE,
      PERMISSIONS.TEACHERS_CREATE,
      PERMISSIONS.ATTENDANCE_MARK,
      PERMISSIONS.ASSIGNMENTS_GRADE,
      PERMISSIONS.EXAMS_GRADE,
      PERMISSIONS.NOTICES_PUBLISH_ALL,
      PERMISSIONS.AI_PROVIDERS_MANAGE,
      PERMISSIONS.BACKUPS_MANAGE,
      PERMISSIONS.SYSTEM_MANAGE,
      PERMISSIONS.SECURITY_LOGS_ALL,
    ]) {
      expect(hasPermission('STUDENT', forbiddenForStudent)).toBe(false);
    }

    expect(hasAllPermissions('STUDENT', [PERMISSIONS.PROFILE_READ, PERMISSIONS.EXAMS_TAKE])).toBe(true);
    expect(hasAllPermissions('STUDENT', [PERMISSIONS.PROFILE_READ, PERMISSIONS.SYSTEM_MANAGE])).toBe(false);
    expect(hasPermission('UNKNOWN_ROLE', PERMISSIONS.PROFILE_READ)).toBe(false);
  });

  it('returns defensive copies from getPermissionsForRole and empty list for unknown roles', () => {
    const studentPerms = getPermissionsForRole('STUDENT');
    studentPerms.push(PERMISSIONS.SYSTEM_MANAGE);
    expect(ROLE_PERMISSIONS.STUDENT.includes(PERMISSIONS.SYSTEM_MANAGE)).toBe(false);
    expect(getPermissionsForRole('SUPERADMIN')).toEqual([]);
  });
});

describe('Auth middleware (authenticate / authorize / requirePermission)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects requests without an access token', async () => {
    const req = { headers: {}, cookies: {} } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn() as NextFunction;

    await authenticate(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects deleted users', async () => {
    const token = generateAccessToken({ id: 'u-del', role: 'ADMIN' });
    mockUserFindUnique.mockResolvedValue({
      id: 'u-del',
      email: 'deleted@example.edu',
      status: 'ACTIVE',
      lockedUntil: null,
      deletedAt: new Date(),
      role: { name: 'ADMIN' },
    });

    const req = { headers: { authorization: `Bearer ${token}` }, cookies: {} } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn() as NextFunction;

    await authenticate(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects SUSPENDED users', async () => {
    const token = generateAccessToken({ id: 'u-susp', role: 'TEACHER' });
    mockUserFindUnique.mockResolvedValue({
      id: 'u-susp',
      email: 'susp@example.edu',
      status: 'SUSPENDED',
      lockedUntil: null,
      deletedAt: null,
      role: { name: 'TEACHER' },
    });

    const req = { headers: { authorization: `Bearer ${token}` }, cookies: {} } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn() as NextFunction;

    await authenticate(req, res, next);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects locked users whose lockedUntil is in the future', async () => {
    const token = generateAccessToken({ id: 'u-lock', role: 'STUDENT' });
    mockUserFindUnique.mockResolvedValue({
      id: 'u-lock',
      email: 'lock@example.edu',
      status: 'ACTIVE',
      lockedUntil: new Date(Date.now() + 60_000),
      deletedAt: null,
      role: { name: 'STUDENT' },
    });

    const req = { headers: { authorization: `Bearer ${token}` }, cookies: {} } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn() as NextFunction;

    await authenticate(req, res, next);
    expect(res.statusCode).toBe(423);
    expect(next).not.toHaveBeenCalled();
  });

  it('ignores a stale JWT role claim and uses the live DB role & permissions', async () => {
    const staleAdminToken = generateAccessToken({ id: 'u-demoted', role: 'ADMIN' });
    mockUserFindUnique.mockResolvedValue({
      id: 'u-demoted',
      email: 'demoted@example.edu',
      status: 'ACTIVE',
      lockedUntil: null,
      deletedAt: null,
      role: { name: 'STUDENT' },
    });

    const req = { headers: {}, cookies: { accessToken: staleAdminToken } } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn() as NextFunction;

    await authenticate(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user?.role).toBe('STUDENT');
    expect(req.user?.permissions).toEqual(getPermissionsForRole('STUDENT'));
    expect(req.user?.permissions).not.toContain(PERMISSIONS.SYSTEM_MANAGE);

    // Confirm authorize('ADMIN') subsequently blocks this demoted user
    const res2 = createMockRes();
    const next2 = jest.fn() as NextFunction;
    authorize('ADMIN')(req, res2, next2);
    expect(res2.statusCode).toBe(403);
    expect(next2).not.toHaveBeenCalled();
  });

  it('requirePermission enforces AND semantics across all listed permissions', () => {
    const guard = requirePermission(PERMISSIONS.PROFILE_READ, PERMISSIONS.SYSTEM_MANAGE);

    const unauthReq = {} as Request;
    const unauthRes = createMockRes();
    const unauthNext = jest.fn() as NextFunction;
    guard(unauthReq, unauthRes, unauthNext);
    expect(unauthRes.statusCode).toBe(401);

    const studentReq = {
      user: { id: 's1', role: 'STUDENT', permissions: getPermissionsForRole('STUDENT') },
    } as Request;
    const studentRes = createMockRes();
    const studentNext = jest.fn() as NextFunction;
    guard(studentReq, studentRes, studentNext);
    expect(studentRes.statusCode).toBe(403);
    expect(studentNext).not.toHaveBeenCalled();

    const adminReq = {
      user: { id: 'a1', role: 'ADMIN', permissions: getPermissionsForRole('ADMIN') },
    } as Request;
    const adminRes = createMockRes();
    const adminNext = jest.fn() as NextFunction;
    guard(adminReq, adminRes, adminNext);
    expect(adminNext).toHaveBeenCalledTimes(1);
  });
});

describe('ProfileService strict RBAC field allow-lists and sync', () => {
  const service = new ProfileService();

  beforeEach(() => {
    jest.clearAllMocks();
    mockTransaction.mockImplementation(async (fn) =>
      fn({
        user: { update: (...args: unknown[]) => mockUserUpdate(...args) },
        teacherProfile: { update: (...args: unknown[]) => mockTeacherUpdate(...args) },
        studentProfile: { update: (...args: unknown[]) => mockStudentUpdate(...args) },
      })
    );
  });

  it('rejects mass-assignment fields for STUDENT with 422', async () => {
    mockUserFindUnique.mockResolvedValue({
      id: 'u-stu',
      email: 'stu@example.edu',
      deletedAt: null,
      role: { name: 'STUDENT' },
      teacherProfile: null,
      studentProfile: { id: 'sp-1' },
    });

    await expect(
      service.updateProfile('u-stu', {
        firstName: 'Ada',
        role: 'ADMIN',
        roleId: 'role-admin',
        status: 'ACTIVE',
        studentId: 'FAKE-001',
        departmentId: '00000000-0000-0000-0000-000000000000',
        courseId: '00000000-0000-0000-0000-000000000001',
        currentSemesterId: '00000000-0000-0000-0000-000000000002',
        enrollmentYear: 2099,
        emailVerified: true,
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it('rejects teacher-only fields for STUDENT and ADMIN with 422', async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: 'u-stu',
      email: 'stu@example.edu',
      deletedAt: null,
      role: { name: 'STUDENT' },
      teacherProfile: null,
      studentProfile: { id: 'sp-1' },
    });
    await expect(
      service.updateProfile('u-stu', { qualification: 'PhD' })
    ).rejects.toMatchObject({ statusCode: 422 });

    mockUserFindUnique.mockResolvedValueOnce({
      id: 'u-adm',
      email: 'adm@example.edu',
      deletedAt: null,
      role: { name: 'ADMIN' },
      teacherProfile: null,
      studentProfile: null,
    });
    await expect(
      service.updateProfile('u-adm', { gender: 'FEMALE', dateOfBirth: '1990-01-01' })
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('rejects forbidden fields for TEACHER with 422', async () => {
    mockUserFindUnique.mockResolvedValue({
      id: 'u-tch',
      email: 'tch@example.edu',
      deletedAt: null,
      role: { name: 'TEACHER' },
      teacherProfile: { id: 'tp-1' },
      studentProfile: null,
    });

    await expect(
      service.updateProfile('u-tch', {
        designation: 'Professor',
        teacherId: 'HACK-ID',
        role: 'ADMIN',
        status: 'ACTIVE',
      })
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it('returns 409 when changing email to one already taken', async () => {
    mockUserFindUnique.mockResolvedValue({
      id: 'u-stu',
      email: 'old@example.edu',
      deletedAt: null,
      role: { name: 'STUDENT' },
      teacherProfile: null,
      studentProfile: { id: 'sp-1' },
    });
    mockUserFindFirst.mockResolvedValue({ id: 'other-user' });

    await expect(
      service.updateProfile('u-stu', { email: 'taken@example.edu' })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it('syncs User + StudentProfile inside a transaction and resets emailVerified on email change', async () => {
    mockUserFindUnique
      .mockResolvedValueOnce({
        id: 'u-stu',
        email: 'old@example.edu',
        deletedAt: null,
        role: { name: 'STUDENT' },
        teacherProfile: null,
        studentProfile: { id: 'sp-1' },
      })
      .mockResolvedValueOnce({
        id: 'u-stu',
        username: 'STU001',
        email: 'new@example.edu',
        emailVerified: false,
        firstName: 'Asha',
        lastName: 'Rao',
        phone: '9876543210',
        profilePhoto: null,
        status: 'ACTIVE',
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: new Date('2026-01-01'),
        deletedAt: null,
        role: { name: 'STUDENT' },
        teacherProfile: null,
        studentProfile: {
          id: 'sp-1',
          studentId: 'STU001',
          firstName: 'Asha',
          lastName: 'Rao',
          phone: '9876543210',
          profilePhoto: null,
          gender: 'FEMALE',
          dateOfBirth: new Date('2004-05-12'),
          enrollmentYear: 2024,
          department: { id: 'd1', name: 'CS', code: 'CS' },
          course: { id: 'c1', name: 'BSc CS', code: 'BSC-CS' },
          currentSemester: { id: 'sem1', name: 'Sem 1', number: 1 },
        },
      });
    mockUserFindFirst.mockResolvedValue(null);
    mockUserUpdate.mockResolvedValue({});
    mockStudentUpdate.mockResolvedValue({});

    const result = await service.updateProfile('u-stu', {
      firstName: 'Asha',
      lastName: 'Rao',
      phone: '9876543210',
      email: 'NEW@Example.EDU',
      gender: 'FEMALE',
      dateOfBirth: '2004-05-12',
    });

    expect(mockUserUpdate).toHaveBeenCalledWith({
      where: { id: 'u-stu' },
      data: {
        firstName: 'Asha',
        lastName: 'Rao',
        phone: '9876543210',
        email: 'new@example.edu',
        emailVerified: false,
      },
    });
    expect(mockStudentUpdate).toHaveBeenCalledWith({
      where: { id: 'sp-1' },
      data: {
        firstName: 'Asha',
        lastName: 'Rao',
        phone: '9876543210',
        gender: 'FEMALE',
        dateOfBirth: new Date('2004-05-12'),
      },
    });
    expect(result.emailVerified).toBe(false);
    expect(result.editableFields).toEqual([
      'firstName',
      'lastName',
      'phone',
      'email',
      'gender',
      'dateOfBirth',
    ]);
    expect(result.permissions).toEqual(getPermissionsForRole('STUDENT'));
  });

  it('falls back to User columns for ADMIN profile and syncs photo updates safely', async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: 'u-adm',
      username: 'admin',
      email: 'admin@example.edu',
      emailVerified: true,
      firstName: 'Chief',
      lastName: 'Warden',
      phone: '9999999999',
      profilePhoto: '/uploads/profile-images/old.png',
      status: 'ACTIVE',
      mustChangePassword: false,
      lastLoginAt: null,
      createdAt: new Date('2025-01-01'),
      deletedAt: null,
      role: { name: 'ADMIN' },
      teacherProfile: null,
      studentProfile: null,
    });

    const profile = await service.getProfile('u-adm');
    expect(profile.profile.firstName).toBe('Chief');
    expect(profile.profile.lastName).toBe('Warden');
    expect(profile.profile.profilePhoto).toBe('/uploads/profile-images/old.png');
    expect(profile.editableFields).toEqual(['firstName', 'lastName', 'phone', 'email']);

    mockUserFindUnique.mockResolvedValueOnce({
      id: 'u-adm',
      profilePhoto: '/uploads/profile-images/old.png',
      deletedAt: null,
      teacherProfile: null,
      studentProfile: null,
    });
    mockUserUpdate.mockResolvedValue({});

    const uploaded = await service.uploadPhoto('u-adm', '../../evil/new.png');
    expect(uploaded).toEqual({ profilePhoto: '/uploads/profile-images/new.png' });
    expect(deleteFile).toHaveBeenCalledWith('profile-images', 'old.png');

    mockUserFindUnique.mockResolvedValueOnce({
      id: 'u-adm',
      profilePhoto: '/uploads/profile-images/new.png',
      deletedAt: null,
      teacherProfile: null,
      studentProfile: null,
    });
    const removed = await service.deletePhoto('u-adm');
    expect(removed).toEqual({ profilePhoto: null });
    expect(deleteFile).toHaveBeenCalledWith('profile-images', 'new.png');
  });

  it('returns role permissions from getPermissions', () => {
    expect(service.getPermissions('TEACHER')).toEqual({
      role: 'TEACHER',
      permissions: getPermissionsForRole('TEACHER'),
    });
  });
});
