import { prisma } from '../../config/database';
import { AssignmentRepository } from './repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { AssignmentStatus } from '@prisma/client';

const repo = new AssignmentRepository();

type Actor = { id: string; role: string };

async function assertTeacherOwnsAssignment(assignment: { teacherId: string }, user?: Actor) {
  if (!user || user.role === 'ADMIN') return;
  if (user.role !== 'TEACHER') throw new ForbiddenError('Not authorized');
  if (assignment.teacherId === user.id) return;
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile || profile.id !== assignment.teacherId) {
    throw new ForbiddenError('Not authorized to access this assignment');
  }
}

export class AssignmentService {
  async listAssignments(query: any) {
    return repo.findAllAssignments(query);
  }

  async getAssignment(id: string) {
    const assignment = await repo.findAssignmentById(id);
    if (!assignment || assignment.deletedAt) throw new NotFoundError('Assignment not found');
    return assignment;
  }

  async createAssignment(data: any) {
    const assignment = await repo.createAssignment({
      subject: { connect: { id: data.subjectId } },
      teacher: { connect: { id: data.teacherId } },
      batch: { connect: { id: data.batchId } },
      title: data.title,
      description: data.description || null,
      instructions: data.instructions || null,
      totalMarks: data.totalMarks,
      publishDate: data.publishDate ? new Date(data.publishDate) : null,
      dueDate: new Date(data.dueDate),
      allowLateSubmission: data.allowLateSubmission ?? false,
      lateSubmissionDays: data.lateSubmissionDays ?? 0,
      latePenaltyPercent: data.latePenaltyPercent ?? null,
      resubmissionAllowed: data.resubmissionAllowed ?? true,
      status: (data.status || 'DRAFT') as AssignmentStatus,
    } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'ASSIGNMENT',
        action: 'ASSIGNMENT_CREATED',
        details: { assignmentId: assignment.id, title: data.title },
      },
    });

    return assignment;
  }

  async updateAssignment(id: string, data: any, user?: Actor) {
    const existing = await repo.findAssignmentById(id);
    if (!existing) throw new NotFoundError('Assignment not found');
    await assertTeacherOwnsAssignment(existing, user);

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.instructions !== undefined) updateData.instructions = data.instructions;
    if (data.totalMarks) updateData.totalMarks = data.totalMarks;
    if (data.publishDate !== undefined) updateData.publishDate = data.publishDate ? new Date(data.publishDate) : null;
    if (data.dueDate) updateData.dueDate = new Date(data.dueDate);
    if (data.allowLateSubmission !== undefined) updateData.allowLateSubmission = data.allowLateSubmission;
    if (data.lateSubmissionDays !== undefined) updateData.lateSubmissionDays = data.lateSubmissionDays;
    if (data.latePenaltyPercent !== undefined) updateData.latePenaltyPercent = data.latePenaltyPercent;
    if (data.resubmissionAllowed !== undefined) updateData.resubmissionAllowed = data.resubmissionAllowed;
    if (data.status) updateData.status = data.status as AssignmentStatus;

    const assignment = await repo.updateAssignment(id, updateData);

    await prisma.activityLog.create({
      data: {
        entityType: 'ASSIGNMENT',
        action: 'ASSIGNMENT_UPDATED',
        details: { assignmentId: id, changes: Object.keys(updateData) },
      },
    });

    return assignment;
  }

  async publishAssignment(id: string, user?: Actor) {
    const existing = await repo.findAssignmentById(id);
    if (!existing) throw new NotFoundError('Assignment not found');
    await assertTeacherOwnsAssignment(existing, user);
    if (existing.status !== 'DRAFT') throw new BadRequestError('Only draft assignments can be published');

    const assignment = await repo.updateAssignment(id, { status: 'PUBLISHED' } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'ASSIGNMENT',
        action: 'ASSIGNMENT_PUBLISHED',
        details: { assignmentId: id, title: existing.title },
      },
    });

    return assignment;
  }

  async deleteAssignment(id: string, user?: Actor) {
    const existing = await repo.findAssignmentById(id);
    if (!existing) throw new NotFoundError('Assignment not found');
    await assertTeacherOwnsAssignment(existing, user);
    return repo.softDeleteAssignment(id);
  }

  async listSubmissions(query: any) {
    return repo.findAllSubmissions(query);
  }

  async getSubmission(id: string, user?: Actor) {
    const submission = await repo.findSubmissionById(id);
    if (!submission) throw new NotFoundError('Submission not found');
    if (user?.role === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      const studentId = profile?.id ?? user.id;
      if (submission.studentId !== user.id && submission.studentId !== studentId) {
        throw new ForbiddenError('Not authorized to view this submission');
      }
    } else if (user?.role === 'TEACHER') {
      const assignment = await repo.findAssignmentById(submission.assignmentId);
      if (!assignment) throw new NotFoundError('Assignment not found');
      await assertTeacherOwnsAssignment(assignment, user);
    }
    return submission;
  }

  async submitAssignment(studentId: string, assignmentId: string, data: any) {
    const assignment = await repo.findAssignmentById(assignmentId);
    if (!assignment) throw new NotFoundError('Assignment not found');
    if (assignment.status === 'CLOSED' || assignment.status === 'ARCHIVED') {
      throw new BadRequestError('Assignment is closed');
    }

    const now = new Date();
    const dueDate = new Date(assignment.dueDate);
    const isLate = now > dueDate;

    if (isLate && !assignment.allowLateSubmission) {
      throw new BadRequestError('Late submission is not allowed for this assignment');
    }

    const existing = await repo.findSubmission(assignmentId, studentId);
    if (existing && existing.status === 'GRADED') {
      throw new BadRequestError('Submission already graded, cannot resubmit');
    }
    if (existing && !assignment.resubmissionAllowed) {
      throw new BadRequestError('Resubmission is not allowed for this assignment');
    }

    const status = isLate ? 'LATE_SUBMITTED' : 'SUBMITTED';

    const updateData: any = {
      content: data.content || null,
      status,
      submittedAt: now,
      isLate,
    };

    if (data.fileName) updateData.fileName = data.fileName;
    if (data.filePath) updateData.filePath = data.filePath;

    if (existing) {
      updateData.resubmittedAt = now;
    }

    const submission = await repo.upsertSubmission(assignmentId, studentId, updateData as any);

    await prisma.activityLog.create({
      data: {
        userId: studentId,
        entityType: 'ASSIGNMENT',
        action: 'ASSIGNMENT_SUBMITTED',
        details: { assignmentId, studentId, isLate, status, hasFile: !!data.filePath },
      },
    });

    return submission;
  }

  async reviewSubmission(submissionId: string, data: { marks: number; feedback?: string | null }, user?: Actor) {
    const submission = await repo.findSubmissionById(submissionId);
    if (!submission) throw new NotFoundError('Submission not found');

    const assignment = await repo.findAssignmentById(submission.assignmentId);
    if (!assignment) throw new NotFoundError('Assignment not found');
    await assertTeacherOwnsAssignment(assignment, user);

    let finalMarks = data.marks;

    if (submission.isLate && assignment.latePenaltyPercent && assignment.latePenaltyPercent > 0) {
      const penalty = data.marks * (assignment.latePenaltyPercent / 100);
      finalMarks = Math.max(0, Math.round((data.marks - penalty) * 100) / 100);
    }

    if (finalMarks > assignment.totalMarks) {
      throw new BadRequestError(`Marks cannot exceed ${assignment.totalMarks}`);
    }

    const updated = await repo.updateSubmission(submissionId, {
      marks: finalMarks,
      feedback: data.feedback || null,
      status: 'GRADED',
      reviewedAt: new Date(),
    } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'ASSIGNMENT',
        action: 'ASSIGNMENT_GRADED',
        details: { submissionId, assignmentId: assignment.id, originalMarks: data.marks, finalMarks, latePenaltyApplied: submission.isLate && assignment.latePenaltyPercent ? assignment.latePenaltyPercent : 0 },
      },
    });

    return updated;
  }

  async getSubmissionsForAssignment(assignmentId: string, user?: Actor) {
    const assignment = await repo.findAssignmentById(assignmentId);
    if (!assignment) throw new NotFoundError('Assignment not found');
    await assertTeacherOwnsAssignment(assignment, user);
    return repo.findAllSubmissions({ assignmentId, limit: 200 });
  }

  async getMySubmissions(studentId: string) {
    return repo.findAllSubmissions({ studentId, limit: 200 });
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async getTeacherAnalytics(teacherId: string) {
    return repo.getTeacherAnalytics(teacherId);
  }

  async getStudentAnalytics(studentId: string) {
    return repo.getStudentAnalytics(studentId);
  }

  async exportData(query: any) {
    const result = await repo.findAllAssignments(query);
    return result.data;
  }

  async getSubmissionFile(submissionId: string, user?: Actor) {
    const submission = await repo.findSubmissionById(submissionId);
    if (!submission) throw new NotFoundError('Submission not found');
    if (user?.role === 'TEACHER') {
      const assignment = await repo.findAssignmentById(submission.assignmentId);
      if (!assignment) throw new NotFoundError('Assignment not found');
      await assertTeacherOwnsAssignment(assignment, user);
    }
    if (!submission.filePath) throw new BadRequestError('No file attached to this submission');
    return submission;
  }
}
