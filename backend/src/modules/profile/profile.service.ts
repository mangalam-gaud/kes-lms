import path from 'path';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { getPermissionsForRole, isRole } from '../../config/rbac';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { AppError } from '../../middleware/errorHandler';
import { deleteFile, getFileUrl } from '../../middleware/upload';
import { invalidateMeCache } from '../auth/auth.service';
import {
  formatProfileZodErrors,
  getEditableFieldsForRole,
  getProfileUpdateSchema,
  StudentProfileUpdateInput,
  TeacherProfileUpdateInput,
} from './profile.validator';

const PROFILE_USER_INCLUDE = {
  role: { select: { name: true } },
  teacherProfile: {
    select: {
      id: true,
      teacherId: true,
      firstName: true,
      lastName: true,
      phone: true,
      profilePhoto: true,
      gender: true,
      dateOfBirth: true,
      qualification: true,
      designation: true,
      experience: true,
      availability: true,
      department: { select: { id: true, name: true, code: true } },
    },
  },
  studentProfile: {
    select: {
      id: true,
      studentId: true,
      firstName: true,
      lastName: true,
      phone: true,
      profilePhoto: true,
      gender: true,
      dateOfBirth: true,
      enrollmentYear: true,
      department: { select: { id: true, name: true, code: true } },
      course: { select: { id: true, name: true, code: true } },
      currentSemester: { select: { id: true, name: true, number: true } },
    },
  },
} as const;

const PROFILE_IMAGE_PREFIX = '/uploads/profile-images/';

function normalizeNullableString(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return value;
}

function safeRemoveOldProfilePhoto(photoUrl: string | null | undefined, keepFilename?: string): void {
  if (!photoUrl || !photoUrl.startsWith(PROFILE_IMAGE_PREFIX)) return;
  const filename = path.basename(photoUrl);
  if (!filename || filename === '.' || filename === '..' || filename === keepFilename) return;
  try {
    deleteFile('profile-images', filename);
  } catch {
    // Ignore filesystem errors for already-removed old images.
  }
}

export class ProfileService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        emailVerified: true,
        firstName: true,
        lastName: true,
        phone: true,
        profilePhoto: true,
        status: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
        deletedAt: true,
        ...PROFILE_USER_INCLUDE,
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'User profile not found');
    }

    const roleName = user.role.name;
    const teacher = user.teacherProfile;
    const student = user.studentProfile;
    const roleProfile = teacher || student;

    const profileData: Record<string, unknown> = {
      firstName: roleProfile?.firstName ?? user.firstName ?? '',
      lastName: roleProfile?.lastName ?? user.lastName ?? '',
      phone: roleProfile?.phone ?? user.phone ?? null,
      profilePhoto: roleProfile?.profilePhoto ?? user.profilePhoto ?? null,
      gender: roleProfile?.gender ?? null,
      dateOfBirth: roleProfile?.dateOfBirth ? roleProfile.dateOfBirth.toISOString() : null,
    };

    if (teacher) {
      profileData.qualification = teacher.qualification ?? null;
      profileData.designation = teacher.designation ?? null;
      profileData.experience = teacher.experience ?? null;
      profileData.availability = teacher.availability;
      profileData.teacherId = teacher.teacherId;
      profileData.department = teacher.department ?? null;
    }

    if (student) {
      profileData.studentId = student.studentId;
      profileData.enrollmentYear = student.enrollmentYear ?? null;
      profileData.department = student.department ?? null;
      profileData.course = student.course ?? null;
      profileData.currentSemester = student.currentSemester ?? null;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      emailVerified: user.emailVerified,
      role: roleName,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      permissions: getPermissionsForRole(roleName),
      editableFields: [...getEditableFieldsForRole(roleName)],
      profile: profileData,
    };
  }

  async updateProfile(userId: string, rawInput: unknown) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        deletedAt: true,
        role: { select: { name: true } },
        teacherProfile: { select: { id: true } },
        studentProfile: { select: { id: true } },
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    const roleName = user.role.name;
    if (!isRole(roleName)) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Unsupported user role');
    }

    const schema = getProfileUpdateSchema(roleName);
    const parsed = schema.safeParse(rawInput);
    if (!parsed.success) {
      throw new AppError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Validation failed',
        formatProfileZodErrors(parsed.error)
      );
    }

    const input = parsed.data;
    const userData: Prisma.UserUpdateInput = {};

    if (input.firstName !== undefined) userData.firstName = input.firstName;
    if (input.lastName !== undefined) userData.lastName = input.lastName;
    if (input.phone !== undefined) userData.phone = normalizeNullableString(input.phone);

    if (input.email !== undefined) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const currentEmail = user.email?.trim().toLowerCase() ?? null;
      if (normalizedEmail !== currentEmail) {
        const conflict = await prisma.user.findFirst({
          where: {
            email: normalizedEmail,
            id: { not: userId },
          },
          select: { id: true },
        });
        if (conflict) {
          throw new AppError(HTTP_STATUS.CONFLICT, 'Email address is already in use');
        }
        userData.email = normalizedEmail;
        userData.emailVerified = false;
      }
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: userData,
        });
      }

      if (roleName === 'TEACHER' && user.teacherProfile) {
        const t = input as TeacherProfileUpdateInput;
        const teacherData: Prisma.TeacherProfileUpdateInput = {};
        if (t.firstName !== undefined) teacherData.firstName = t.firstName;
        if (t.lastName !== undefined) teacherData.lastName = t.lastName;
        if (t.phone !== undefined) teacherData.phone = normalizeNullableString(t.phone);
        if (t.gender !== undefined) teacherData.gender = normalizeNullableString(t.gender);
        if (t.dateOfBirth !== undefined) {
          teacherData.dateOfBirth =
            t.dateOfBirth === null || t.dateOfBirth === '' ? null : new Date(t.dateOfBirth);
        }
        if (t.qualification !== undefined) teacherData.qualification = normalizeNullableString(t.qualification);
        if (t.designation !== undefined) teacherData.designation = normalizeNullableString(t.designation);
        if (t.experience !== undefined) teacherData.experience = t.experience;
        if (t.availability !== undefined) teacherData.availability = t.availability;

        if (Object.keys(teacherData).length > 0) {
          await tx.teacherProfile.update({
            where: { id: user.teacherProfile.id },
            data: teacherData,
          });
        }
      }

      if (roleName === 'STUDENT' && user.studentProfile) {
        const s = input as StudentProfileUpdateInput;
        const studentData: Prisma.StudentProfileUpdateInput = {};
        if (s.firstName !== undefined) studentData.firstName = s.firstName;
        if (s.lastName !== undefined) studentData.lastName = s.lastName;
        if (s.phone !== undefined) studentData.phone = normalizeNullableString(s.phone);
        if (s.gender !== undefined) studentData.gender = normalizeNullableString(s.gender);
        if (s.dateOfBirth !== undefined) {
          studentData.dateOfBirth =
            s.dateOfBirth === null || s.dateOfBirth === '' ? null : new Date(s.dateOfBirth);
        }

        if (Object.keys(studentData).length > 0) {
          await tx.studentProfile.update({
            where: { id: user.studentProfile.id },
            data: studentData,
          });
        }
      }
    });

    invalidateMeCache(userId);
    return this.getProfile(userId);
  }

  async uploadPhoto(userId: string, uploadedFilename: string): Promise<{ profilePhoto: string }> {
    const safeFilename = path.basename(uploadedFilename);
    if (!safeFilename || safeFilename === '.' || safeFilename === '..') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Invalid uploaded file');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        profilePhoto: true,
        deletedAt: true,
        teacherProfile: { select: { id: true, profilePhoto: true } },
        studentProfile: { select: { id: true, profilePhoto: true } },
      },
    });

    if (!user || user.deletedAt) {
      safeRemoveOldProfilePhoto(getFileUrl('profile-images', safeFilename));
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    const profilePhoto = getFileUrl('profile-images', safeFilename);
    const oldPhotos = new Set<string | null | undefined>([
      user.profilePhoto,
      user.teacherProfile?.profilePhoto,
      user.studentProfile?.profilePhoto,
    ]);

    try {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { profilePhoto },
        });
        if (user.teacherProfile) {
          await tx.teacherProfile.update({
            where: { id: user.teacherProfile.id },
            data: { profilePhoto },
          });
        }
        if (user.studentProfile) {
          await tx.studentProfile.update({
            where: { id: user.studentProfile.id },
            data: { profilePhoto },
          });
        }
      });
    } catch (error) {
      safeRemoveOldProfilePhoto(profilePhoto);
      throw error;
    }

    for (const oldPhoto of oldPhotos) {
      safeRemoveOldProfilePhoto(oldPhoto, safeFilename);
    }

    invalidateMeCache(userId);
    return { profilePhoto };
  }

  async deletePhoto(userId: string): Promise<{ profilePhoto: null }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        profilePhoto: true,
        deletedAt: true,
        teacherProfile: { select: { id: true, profilePhoto: true } },
        studentProfile: { select: { id: true, profilePhoto: true } },
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    const oldPhotos = new Set<string | null | undefined>([
      user.profilePhoto,
      user.teacherProfile?.profilePhoto,
      user.studentProfile?.profilePhoto,
    ]);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { profilePhoto: null },
      });
      if (user.teacherProfile) {
        await tx.teacherProfile.update({
          where: { id: user.teacherProfile.id },
          data: { profilePhoto: null },
        });
      }
      if (user.studentProfile) {
        await tx.studentProfile.update({
          where: { id: user.studentProfile.id },
          data: { profilePhoto: null },
        });
      }
    });

    for (const oldPhoto of oldPhotos) {
      safeRemoveOldProfilePhoto(oldPhoto);
    }

    invalidateMeCache(userId);
    return { profilePhoto: null };
  }

  getPermissions(role: string): { role: string; permissions: string[] } {
    return {
      role,
      permissions: getPermissionsForRole(role),
    };
  }
}
