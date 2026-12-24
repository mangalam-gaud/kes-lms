import { prisma } from '../../config/database';
import { ExamRepository } from './repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { ExamStatus, ExamAttemptStatus } from '@prisma/client';

const repo = new ExamRepository();

export class ExamService {
  // ─── Questions ──────────────────────────────────────────────
  async listQuestions(query: any) {
    return repo.findAllQuestions(query);
  }

  async getQuestion(id: string) {
    const question = await repo.findQuestionById(id);
    if (!question || question.deletedAt) throw new NotFoundError('Question not found');
    return question;
  }

  async createQuestion(data: any) {
    const question = await repo.createQuestion({
      subject: { connect: { id: data.subjectId } },
      teacher: { connect: { id: data.teacherId } },
      questionText: data.questionText,
      questionType: data.questionType,
      marks: data.marks,
      difficulty: data.difficulty,
      options: data.options || undefined,
      correctAnswer: data.correctAnswer || null,
      explanation: data.explanation || null,
      tags: data.tags || null,
    } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'QUESTION',
        action: 'QUESTION_CREATED',
        details: { questionId: question.id, questionType: data.questionType },
      },
    });

    return question;
  }

  async updateQuestion(id: string, data: any) {
    const existing = await repo.findQuestionById(id);
    if (!existing) throw new NotFoundError('Question not found');

    const updateData: any = {};
    if (data.questionText) updateData.questionText = data.questionText;
    if (data.questionType) updateData.questionType = data.questionType;
    if (data.marks) updateData.marks = data.marks;
    if (data.difficulty) updateData.difficulty = data.difficulty;
    if (data.options !== undefined) updateData.options = data.options;
    if (data.correctAnswer !== undefined) updateData.correctAnswer = data.correctAnswer;
    if (data.explanation !== undefined) updateData.explanation = data.explanation;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.subjectId) updateData.subject = { connect: { id: data.subjectId } };
    if (data.teacherId) updateData.teacher = { connect: { id: data.teacherId } };

    const question = await repo.updateQuestion(id, updateData as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'QUESTION',
        action: 'QUESTION_UPDATED',
        details: { questionId: id, changes: Object.keys(updateData) },
      },
    });

    return question;
  }

  async deleteQuestion(id: string) {
    const existing = await repo.findQuestionById(id);
    if (!existing) throw new NotFoundError('Question not found');
    return repo.softDeleteQuestion(id);
  }

  // ─── Exams ──────────────────────────────────────────────────
  async listExams(query: any) {
    return repo.findAllExams(query);
  }

  async getExam(id: string, user?: { id: string; role: string }) {
    const exam = await repo.findExamById(id);
    if (!exam || exam.deletedAt) throw new NotFoundError('Exam not found');

    if (user?.role === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      const studentId = profile?.id ?? user.id;

      const enrolled = await prisma.batchStudent.findFirst({
        where: { batchId: exam.batchId, studentId, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!enrolled) {
        throw new ForbiddenError('Not enrolled in this exam batch');
      }

      const attempt = await repo.findAttempt(id, studentId);
      const canSeeAnswers = !!attempt && attempt.status === 'EVALUATED';

      if (!canSeeAnswers) {
        return {
          ...exam,
          questions: exam.questions.map((eq) => {
            const { correctAnswer: _ca, explanation: _exp, ...safeQuestion } = eq.question;
            return { ...eq, question: safeQuestion };
          }),
        };
      }
    }

    return exam;
  }

  async createExam(data: any) {
    const exam = await repo.createExam({
      subject: { connect: { id: data.subjectId } },
      teacher: { connect: { id: data.teacherId } },
      batch: { connect: { id: data.batchId } },
      title: data.title,
      description: data.description || null,
      instructions: data.instructions || null,
      durationMinutes: data.durationMinutes,
      passPercentage: data.passPercentage || 40,
      totalMarks: data.totalMarks || 0,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      status: (data.status || 'DRAFT') as ExamStatus,
    } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'EXAM_CREATED',
        details: { examId: exam.id, title: data.title },
      },
    });

    return exam;
  }

  async updateExam(id: string, data: any) {
    const existing = await repo.findExamById(id);
    if (!existing) throw new NotFoundError('Exam not found');

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.instructions !== undefined) updateData.instructions = data.instructions;
    if (data.subjectId) updateData.subject = { connect: { id: data.subjectId } };
    if (data.teacherId) updateData.teacher = { connect: { id: data.teacherId } };
    if (data.batchId) updateData.batch = { connect: { id: data.batchId } };
    if (data.durationMinutes) updateData.durationMinutes = data.durationMinutes;
    if (data.totalMarks !== undefined) updateData.totalMarks = data.totalMarks;
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate) updateData.endDate = new Date(data.endDate);
    if (data.status) updateData.status = data.status as ExamStatus;

    const exam = await repo.updateExam(id, updateData as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'EXAM_UPDATED',
        details: { examId: id, changes: Object.keys(updateData) },
      },
    });

    return exam;
  }

  async publishExam(id: string) {
    const existing = await repo.findExamById(id);
    if (!existing) throw new NotFoundError('Exam not found');
    if (existing.status !== 'DRAFT') throw new BadRequestError('Only draft exams can be published');

    const exam = await repo.updateExam(id, { status: 'PUBLISHED' } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'EXAM_PUBLISHED',
        details: { examId: id, title: existing.title },
      },
    });

    return exam;
  }

  async deleteExam(id: string) {
    const existing = await repo.findExamById(id);
    if (!existing) throw new NotFoundError('Exam not found');
    return repo.softDeleteExam(id);
  }

  async addQuestionToExam(examId: string, questionId: string, marks?: number, order?: number) {
    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');

    const question = await repo.findQuestionById(questionId);
    if (!question) throw new NotFoundError('Question not found');

    const existingQuestion = exam.questions.find((q) => q.questionId === questionId);
    if (existingQuestion) throw new BadRequestError('Question already added to exam');

    const nextOrder = order ?? (exam.questions.length > 0 ? Math.max(...exam.questions.map((q) => q.order)) + 1 : 1);

    const eq = await repo.addQuestionToExam(examId, questionId, marks ?? question.marks, nextOrder);

    const totalMarks = exam.questions.reduce((sum, q) => sum + q.marks, 0) + (marks ?? question.marks);
    await repo.updateExam(examId, { totalMarks } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'QUESTION_ADDED_TO_EXAM',
        details: { examId, questionId, marks: marks ?? question.marks },
      },
    });

    return eq;
  }

  async removeQuestionFromExam(examId: string, questionId: string) {
    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');

    const eq = exam.questions.find((q) => q.questionId === questionId);
    if (!eq) throw new NotFoundError('Question not found in exam');

    await repo.removeQuestionFromExam(examId, questionId);

    const totalMarks = exam.questions.reduce((sum, q) => sum + q.marks, 0) - eq.marks;
    await repo.updateExam(examId, { totalMarks } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'QUESTION_REMOVED_FROM_EXAM',
        details: { examId, questionId },
      },
    });

    return { message: 'Question removed from exam' };
  }

  // ─── Attempts ──────────────────────────────────────────────
  async startExam(studentId: string, examId: string, ipAddress?: string, userAgent?: string) {
    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');
    if (exam.status === 'DRAFT') throw new BadRequestError('Exam is not published yet');
    if (exam.status === 'ARCHIVED' || exam.status === 'COMPLETED') throw new BadRequestError('Exam is closed');

    const now = new Date();
    if (now < exam.startDate) throw new BadRequestError('Exam has not started yet');
    if (now > exam.endDate) throw new BadRequestError('Exam has already ended');

    const existing = await repo.findAttempt(examId, studentId);
    if (existing) {
      if (existing.status === 'IN_PROGRESS') {
        const elapsed = (now.getTime() - new Date(existing.startedAt!).getTime()) / 60000;
        if (elapsed < exam.durationMinutes) return existing;
        await this.autoSubmitExam(existing.id);
        throw new BadRequestError('Previous attempt was auto-submitted due to time expiry');
      }
      if (existing.status === 'SUBMITTED' || existing.status === 'AUTO_SUBMITTED' || existing.status === 'EVALUATED') {
        throw new BadRequestError('You have already submitted this exam');
      }
    }

    const attempt = await repo.createAttempt({
      exam: { connect: { id: examId } },
      student: { connect: { id: studentId } },
      startedAt: now,
      status: 'IN_PROGRESS' as ExamAttemptStatus,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      totalMarks: exam.totalMarks,
    } as any);

    if (exam.status === 'PUBLISHED' || exam.status === 'SCHEDULED') {
      await repo.updateExam(examId, { status: 'LIVE' } as any);
    }

    await prisma.activityLog.create({
      data: {
        userId: studentId,
        entityType: 'EXAM',
        action: 'EXAM_STARTED',
        details: { examId, attemptId: attempt.id },
      },
    });

    return attempt;
  }

  async saveAnswer(studentId: string, examId: string, data: { questionId: string; selectedOption?: string | null; answerText?: string | null; answerState?: string }) {
    const attempt = await repo.findAttempt(examId, studentId);
    if (!attempt) throw new BadRequestError('No active attempt found. Start the exam first.');
    if (attempt.status !== 'IN_PROGRESS') throw new BadRequestError('Exam is not in progress');

    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');

    const now = new Date();
    const elapsed = (now.getTime() - new Date(attempt.startedAt!).getTime()) / 60000;
    if (elapsed > exam.durationMinutes) {
      await this.autoSubmitExam(attempt.id);
      throw new BadRequestError('Time is up. Exam auto-submitted.');
    }

    const examQuestion = exam.questions.find((q) => q.questionId === data.questionId);
    if (!examQuestion) throw new BadRequestError('Question not part of this exam');

    const question = examQuestion.question;

    let isCorrect = false;
    let marksObtained = 0;

    if (question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE') {
      if (data.selectedOption && question.correctAnswer) {
        isCorrect = data.selectedOption === question.correctAnswer;
        marksObtained = isCorrect ? examQuestion.marks : 0;
      }
    }

    const answer = await repo.upsertAnswer(attempt.id, examQuestion.id, {
      selectedOption: data.selectedOption || null,
      answerText: data.answerText || null,
      isCorrect,
      marksObtained,
      answerState: data.answerState || 'NOT_VISITED',
      attemptId: attempt.id,
      questionId: examQuestion.id,
    });

    const allAnswers = await prisma.examAnswer.findMany({ where: { attemptId: attempt.id } });
    const score = allAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
    await repo.updateAttempt(attempt.id, { score } as any);

    return answer;
  }

  async saveAnswers(studentId: string, examId: string, answers: { questionId: string; answer?: string | null; answerState?: string }[]) {
    const attempt = await repo.findAttempt(examId, studentId);
    if (!attempt) throw new BadRequestError('No active attempt found');
    if (attempt.status !== 'IN_PROGRESS') throw new BadRequestError('Exam is not in progress');

    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');

    const now = new Date();
    const elapsed = (now.getTime() - new Date(attempt.startedAt!).getTime()) / 60000;
    if (elapsed > exam.durationMinutes) {
      await this.autoSubmitExam(attempt.id);
      throw new BadRequestError('Time is up. Exam auto-submitted.');
    }

    const results: any[] = [];

    for (const ans of answers) {
      const examQuestion = exam.questions.find((q) => q.questionId === ans.questionId);
      if (!examQuestion) continue;

      const question = examQuestion.question;

      let isCorrect = false;
      let marksObtained = 0;

      if ((question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE') && ans.answer && question.correctAnswer) {
        isCorrect = ans.answer === question.correctAnswer;
        marksObtained = isCorrect ? examQuestion.marks : 0;
      }

      const fieldKey = (question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE') ? 'selectedOption' : 'answerText';

      const result = await repo.upsertAnswer(attempt.id, examQuestion.id, {
        [fieldKey]: ans.answer || null,
        isCorrect,
        marksObtained,
        answerState: ans.answerState || 'NOT_VISITED',
        attemptId: attempt.id,
        questionId: examQuestion.id,
      } as any);

      results.push(result);
    }

    const allAnswers = await prisma.examAnswer.findMany({ where: { attemptId: attempt.id } });
    const score = allAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
    await repo.updateAttempt(attempt.id, { score } as any);

    return results;
  }

  async submitExam(studentId: string, examId: string) {
    const attempt = await repo.findAttempt(examId, studentId);
    if (!attempt) throw new BadRequestError('No active attempt found');
    if (attempt.status !== 'IN_PROGRESS') throw new BadRequestError('Exam is not in progress');

    return this.finalizeAttempt(attempt.id, 'SUBMITTED');
  }

  async autoSubmitExam(attemptId: string) {
    return this.finalizeAttempt(attemptId, 'AUTO_SUBMITTED');
  }

  private async finalizeAttempt(attemptId: string, status: 'SUBMITTED' | 'AUTO_SUBMITTED') {
    const attempt = await repo.findAttemptById(attemptId);
    if (!attempt) throw new NotFoundError('Attempt not found');

    const allAnswers = attempt.answers;
    const score = allAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
    const totalMarks = attempt.totalMarks || attempt.exam.totalMarks || 0;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const passStatus = percentage >= 40 ? 'PASS' : 'FAIL';

    const updated = await repo.updateAttempt(attemptId, {
      status: status as ExamAttemptStatus,
      submittedAt: new Date(),
      score,
      percentage,
      passStatus,
    } as any);

    await prisma.activityLog.create({
      data: {
        userId: attempt.studentId,
        entityType: 'EXAM',
        action: status === 'AUTO_SUBMITTED' ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
        details: { attemptId, examId: attempt.examId, score, percentage, passStatus },
      },
    });

    return updated;
  }

  async evaluateAnswers(attemptId: string) {
    const attempt = await repo.findAttemptById(attemptId);
    if (!attempt) throw new NotFoundError('Attempt not found');

    for (const answer of attempt.answers) {
      const question = answer.question.question;
      if (question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE') {
        if (answer.selectedOption && question.correctAnswer) {
          const isCorrect = answer.selectedOption === question.correctAnswer;
          const marksObtained = isCorrect ? answer.question.marks : 0;
          if (answer.isCorrect !== isCorrect || answer.marksObtained !== marksObtained) {
            await repo.upsertAnswer(attempt.id, answer.questionId, {
              selectedOption: answer.selectedOption,
              isCorrect,
              marksObtained,
              answerState: answer.answerState,
              attemptId: attempt.id,
              questionId: answer.questionId,
            });
          }
        }
      }
    }

    const updatedAttempt = await repo.findAttemptById(attemptId);
    const allAnswers = updatedAttempt!.answers;
    const score = allAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
    const totalMarks = updatedAttempt!.totalMarks || updatedAttempt!.exam.totalMarks || 0;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const passStatus = percentage >= 40 ? 'PASS' : 'FAIL';

    return repo.updateAttempt(attemptId, {
      status: 'EVALUATED' as ExamAttemptStatus,
      score,
      percentage,
      passStatus,
    } as any);
  }

  async logAntiCheatEvent(studentId: string, examId: string, eventType: string, details?: any) {
    const attempt = await repo.findAttempt(examId, studentId);
    if (!attempt) throw new NotFoundError('No active attempt found');

    const attemptWithWarnings = await repo.findAttemptById(attempt.id);
    if (!attemptWithWarnings) throw new NotFoundError('Attempt not found');

    const currentWarnings = attemptWithWarnings.warnings.length;
    const warningLevel = currentWarnings + 1;

    const event = await repo.createAntiCheatEvent({
      attempt: { connect: { id: attempt.id } },
      eventType,
      details: details || undefined,
      warning: warningLevel,
    } as any);

    if (warningLevel >= 3) {
      await prisma.activityLog.create({
        data: {
          userId: studentId,
          entityType: 'EXAM',
          action: 'ANTI_CHEAT_THRESHOLD_REACHED',
          details: { attemptId: attempt.id, warnings: warningLevel, eventType },
        },
      });
    }

    return event;
  }

  async getExamReport(examId: string) {
    const exam = await repo.findExamById(examId);
    if (!exam) throw new NotFoundError('Exam not found');

    const attempts = await prisma.examAttempt.findMany({
      where: { examId, status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'] } },
    });

    const totalAttempts = attempts.length;
    const passed = attempts.filter((a) => a.passStatus === 'PASS').length;
    const failed = totalAttempts - passed;
    const averageScore = totalAttempts > 0 ? Math.round(attempts.reduce((s, a) => s + (a.score || 0), 0) / totalAttempts) : 0;
    const averagePercentage = totalAttempts > 0 ? Math.round(attempts.reduce((s, a) => s + (a.percentage || 0), 0) / totalAttempts) : 0;

    return {
      examId,
      examTitle: exam.title,
      totalAttempts,
      passed,
      failed,
      passRate: totalAttempts > 0 ? Math.round((passed / totalAttempts) * 100) : 0,
      averageScore,
      averagePercentage,
    };
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async getTeacherAnalytics(teacherId: string) {
    return repo.getTeacherAnalytics(teacherId);
  }

  async getStudentAttempts(studentId: string) {
    return repo.getStudentAttempts(studentId);
  }

  async getAttemptById(attemptId: string) {
    const attempt = await repo.findAttemptById(attemptId);
    if (!attempt) throw new NotFoundError('Attempt not found');
    return attempt;
  }

  async getAttemptsForExam(examId: string) {
    return repo.findAllAttempts({ examId, limit: 200 });
  }

  async publishResults(examId: string) {
    const existing = await repo.findExamById(examId);
    if (!existing) throw new NotFoundError('Exam not found');

    const exam = await repo.markResultPublished(examId);

    await prisma.activityLog.create({
      data: {
        entityType: 'EXAM',
        action: 'EXAM_RESULTS_PUBLISHED',
        details: { examId, title: existing.title },
      },
    });

    return exam;
  }

  async updateAnswerGrade(attemptId: string, answerId: string, marksObtained: number, feedback?: string) {
    const attempt = await repo.findAttemptById(attemptId);
    if (!attempt) throw new NotFoundError('Attempt not found');

    const answer = attempt.answers.find((a) => a.id === answerId);
    if (!answer) throw new NotFoundError('Answer not found');

    const updated = await prisma.examAnswer.update({
      where: { id: answerId },
      data: { marksObtained, feedback: feedback || null, isCorrect: marksObtained > 0 },
    });

    const allAnswers = await prisma.examAnswer.findMany({ where: { attemptId } });
    const score = allAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
    const totalMarks = attempt.totalMarks || attempt.exam.totalMarks || 0;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const passStatus = percentage >= 40 ? 'PASS' : 'FAIL';

    await repo.updateAttempt(attemptId, { score, percentage, passStatus, status: 'EVALUATED' } as any);

    return updated;
  }

  async exportExams(query: any) {
    const result = await repo.findAllExams(query);
    return result.data;
  }
}
