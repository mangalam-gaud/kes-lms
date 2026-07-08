import { prisma } from '../../config/database';
import { Prisma, ExamStatus, ExamAttemptStatus, QuestionType, DifficultyLevel } from '@prisma/client';

const questionInclude = {
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, firstName: true, lastName: true } },
};

const examInclude = {
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, firstName: true, lastName: true } },
  batch: { select: { id: true, name: true } },
  _count: { select: { questions: true, attempts: true } },
};

const examFullInclude = {
  ...examInclude,
  questions: {
    include: {
      question: true,
    },
    orderBy: { order: 'asc' as const },
  },
};

const attemptInclude = {
  exam: { select: { id: true, title: true, durationMinutes: true, totalMarks: true, passPercentage: true } },
  student: { select: { id: true, firstName: true, lastName: true, studentId: true } },
  answers: true,
};

const attemptFullInclude = {
  ...attemptInclude,
  answers: {
    include: {
      question: {
        include: { question: true },
      },
    },
  },
  warnings: { orderBy: { createdAt: 'desc' as const } },
};

export class ExamRepository {
  async findAllQuestions(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.QuestionBankWhereInput = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { questionText: { contains: query.search, mode: 'insensitive' } },
        { tags: { contains: query.search, mode: 'insensitive' } },
        { subject: { name: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { lastName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }
    if (query.subjectId) where.subjectId = query.subjectId;
    if (query.questionType) where.questionType = query.questionType as QuestionType;
    if (query.difficulty) where.difficulty = query.difficulty as DifficultyLevel;

    const orderBy: Prisma.QuestionBankOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    const sortableFields = ['questionText', 'questionType', 'difficulty', 'marks', 'createdAt'];
    if (sortableFields.includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.questionBank.findMany({ where, include: questionInclude, skip, take: limit, orderBy }),
      prisma.questionBank.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findQuestionById(id: string) {
    return prisma.questionBank.findUnique({
      where: { id },
      include: questionInclude,
    });
  }

  async createQuestion(data: Prisma.QuestionBankCreateInput) {
    return prisma.questionBank.create({ data, include: questionInclude });
  }

  async updateQuestion(id: string, data: Prisma.QuestionBankUpdateInput) {
    return prisma.questionBank.update({ where: { id }, data, include: questionInclude });
  }

  async softDeleteQuestion(id: string) {
    return prisma.questionBank.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async findAllExams(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ExamWhereInput = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { subject: { name: { contains: query.search, mode: 'insensitive' } } },
        { batch: { name: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { lastName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }
    if (query.subjectId) where.subjectId = query.subjectId;
    if (query.teacherId) where.teacherId = query.teacherId;
    if (query.batchId) where.batchId = query.batchId;
    if (query.status) where.status = query.status as ExamStatus;
    if (query.dateFrom || query.dateTo) {
      where.startDate = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const orderBy: Prisma.ExamOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    const sortableFields = ['title', 'startDate', 'endDate', 'durationMinutes', 'totalMarks', 'status', 'createdAt'];
    if (sortableFields.includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.exam.findMany({ where, include: examInclude, skip, take: limit, orderBy }),
      prisma.exam.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findExamById(id: string) {
    return prisma.exam.findUnique({
      where: { id },
      include: examFullInclude,
    });
  }

  async createExam(data: Prisma.ExamCreateInput) {
    return prisma.exam.create({ data, include: examInclude });
  }

  async updateExam(id: string, data: Prisma.ExamUpdateInput) {
    return prisma.exam.update({ where: { id }, data, include: examInclude });
  }

  async softDeleteExam(id: string) {
    return prisma.exam.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async addQuestionToExam(examId: string, questionId: string, marks: number, order: number) {
    return prisma.examQuestion.create({
      data: {
        exam: { connect: { id: examId } },
        question: { connect: { id: questionId } },
        marks,
        order,
      },
      include: { question: true },
    });
  }

  async removeQuestionFromExam(examId: string, questionId: string) {
    return prisma.examQuestion.delete({
      where: { examId_questionId: { examId, questionId } },
    });
  }

  async findAttempt(examId: string, studentId: string) {
    return prisma.examAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
      include: attemptInclude,
    });
  }

  async findAttemptById(id: string) {
    return prisma.examAttempt.findUnique({
      where: { id },
      include: attemptFullInclude,
    });
  }

  async createAttempt(data: Prisma.ExamAttemptCreateInput) {
    return prisma.examAttempt.create({ data, include: attemptInclude });
  }

  async updateAttempt(id: string, data: Prisma.ExamAttemptUpdateInput) {
    return prisma.examAttempt.update({ where: { id }, data, include: attemptFullInclude });
  }

  async upsertAnswer(attemptId: string, questionId: string, data: Prisma.ExamAnswerUncheckedCreateInput) {
    return prisma.examAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      create: {
        attempt: { connect: { id: attemptId } },
        question: { connect: { id: questionId } },
        selectedOption: data.selectedOption || null,
        answerText: data.answerText || null,
        isCorrect: data.isCorrect ?? false,
        marksObtained: data.marksObtained ?? 0,
        feedback: data.feedback || null,
        answerState: data.answerState || 'NOT_VISITED',
      },
      update: {
        selectedOption: data.selectedOption,
        answerText: data.answerText,
        isCorrect: data.isCorrect ?? false,
        marksObtained: data.marksObtained ?? 0,
        feedback: data.feedback,
        answerState: data.answerState,
      },
    });
  }

  async createAntiCheatEvent(data: Prisma.AntiCheatEventCreateInput) {
    return prisma.antiCheatEvent.create({ data });
  }

  async findAllAttempts(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ExamAttemptWhereInput = {};

    if (query.examId) where.examId = query.examId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status as ExamAttemptStatus;
    if (query.search) {
      where.OR = [
        { student: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { student: { lastName: { contains: query.search, mode: 'insensitive' } } },
        { student: { studentId: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.examAttempt.findMany({
        where,
        include: {
          exam: { select: { id: true, title: true, totalMarks: true } },
          student: { select: { id: true, firstName: true, lastName: true, studentId: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.examAttempt.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getAnalytics() {
    const [totalExams, publishedExams, draftExams, totalAttempts, submittedAttempts, passedAttempts] = await Promise.all([
      prisma.exam.count({ where: { deletedAt: null } }),
      prisma.exam.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      prisma.exam.count({ where: { status: 'DRAFT', deletedAt: null } }),
      prisma.examAttempt.count(),
      prisma.examAttempt.count({ where: { status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'] } } }),
      prisma.examAttempt.count({ where: { passStatus: 'PASS' } }),
    ]);

    const avgScore = await prisma.examAttempt.aggregate({
      _avg: { score: true, percentage: true },
      where: { status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'] } },
    });

    return {
      totalExams,
      publishedExams,
      draftExams,
      totalAttempts,
      submittedAttempts,
      passedAttempts,
      failedAttempts: submittedAttempts - passedAttempts,
      passRate: submittedAttempts > 0 ? Math.round((passedAttempts / submittedAttempts) * 100) : 0,
      averageScore: Math.round(avgScore._avg.score || 0),
      averagePercentage: Math.round(avgScore._avg.percentage || 0),
    };
  }

  async getTeacherAnalytics(teacherId: string) {
    const [totalExams, publishedExams, totalAttempts] = await Promise.all([
      prisma.exam.count({ where: { teacherId, deletedAt: null } }),
      prisma.exam.count({ where: { teacherId, status: 'PUBLISHED', deletedAt: null } }),
      prisma.examAttempt.count({ where: { exam: { teacherId } } }),
    ]);

    return { totalExams, publishedExams, totalAttempts };
  }

  async getStudentAttempts(studentId: string) {
    const [attempts, total] = await Promise.all([
      prisma.examAttempt.findMany({
        where: { studentId },
        include: {
          exam: { select: { id: true, title: true, totalMarks: true, passPercentage: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.examAttempt.count({ where: { studentId } }),
    ]);

    return { data: attempts, total };
  }

  async markResultPublished(examId: string) {
    return prisma.exam.update({
      where: { id: examId },
      data: { status: 'COMPLETED' },
      include: examInclude,
    });
  }
}
