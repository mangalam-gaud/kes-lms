import { prisma } from '../../config/database';
import { Prisma, AttendanceStatus } from '@prisma/client';

const attendanceInclude = {
  lecture: {
    select: {
      id: true, title: true, scheduledAt: true, startTime: true, endTime: true, duration: true,
      subject: { select: { id: true, name: true } },
      teacher: { select: { id: true, firstName: true, lastName: true } },
      batch: { select: { id: true, name: true } },
    },
  },
  student: {
    select: { id: true, firstName: true, lastName: true, studentId: true, profilePhoto: true },
  },
};

export class AttendanceRepository {
  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AttendanceRecordWhereInput = {};

    if (query.search) {
      where.OR = [
        { student: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { student: { lastName: { contains: query.search, mode: 'insensitive' } } },
        { student: { studentId: { contains: query.search, mode: 'insensitive' } } },
        { lecture: { title: { contains: query.search, mode: 'insensitive' } } },
        { lecture: { subject: { name: { contains: query.search, mode: 'insensitive' } } } },
        { lecture: { batch: { name: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }
    if (query.lectureId) where.lectureId = query.lectureId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status as AttendanceStatus;
    if (query.batchId) where.lecture = { ...where.lecture as any, batchId: query.batchId };
    if (query.subjectId) where.lecture = { ...where.lecture as any, subjectId: query.subjectId };
    if (query.teacherId) where.lecture = { ...where.lecture as any, teacherId: query.teacherId };
    if (query.type === 'recovery') where.isRecovered = true;
    if (query.type === 'live') where.isRecovered = false;
    if (query.dateFrom || query.dateTo) {
      where.lecture = {
        ...(where.lecture as any || {}),
        scheduledAt: {
          ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
          ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
        },
      };
    }

    const orderBy: Prisma.AttendanceRecordOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    const sortableFields = ['createdAt', 'finalScore', 'presenceScore', 'faceScore', 'visibilityScore', 'interactionScore', 'activeTimeSeconds', 'heartbeatCount'];
    if (sortBy === 'studentName') {
      orderBy.student = { firstName: sortOrder };
    } else if (sortableFields.includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.attendanceRecord.findMany({ where, include: attendanceInclude, skip, take: limit, orderBy }),
      prisma.attendanceRecord.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findById(id: string) {
    return prisma.attendanceRecord.findUnique({ where: { id }, include: attendanceInclude });
  }

  async findByLecture(lectureId: string) {
    return prisma.attendanceRecord.findMany({
      where: { lectureId },
      include: attendanceInclude,
      orderBy: { student: { firstName: 'asc' } },
    });
  }

  async findByStudent(studentId: string, query?: any) {
    const where: Prisma.AttendanceRecordWhereInput = { studentId };
    if (query?.dateFrom || query?.dateTo) {
      where.lecture = {
        scheduledAt: {
          ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
          ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
        },
      };
    }
    return prisma.attendanceRecord.findMany({
      where,
      include: attendanceInclude,
      orderBy: { createdAt: 'desc' },
      take: query?.limit || 50,
    });
  }

  async findByLectureAndStudent(lectureId: string, studentId: string) {
    return prisma.attendanceRecord.findUnique({
      where: { lectureId_studentId: { lectureId, studentId } },
      include: attendanceInclude,
    });
  }

  async upsert(lectureId: string, studentId: string, data: Prisma.AttendanceRecordCreateInput | Prisma.AttendanceRecordUpdateInput) {
    return prisma.attendanceRecord.upsert({
      where: { lectureId_studentId: { lectureId, studentId } },
      create: { lecture: { connect: { id: lectureId } }, student: { connect: { id: studentId } }, ...data } as any,
      update: data as any,
      include: attendanceInclude,
    });
  }

  async update(id: string, data: Prisma.AttendanceRecordUpdateInput) {
    return prisma.attendanceRecord.update({ where: { id }, data, include: attendanceInclude });
  }

  async getAnalytics(filters?: { batchId?: string; subjectId?: string; teacherId?: string; dateFrom?: string; dateTo?: string }) {
    const where: Prisma.AttendanceRecordWhereInput = {};
    if (filters?.batchId || filters?.subjectId || filters?.teacherId || filters?.dateFrom || filters?.dateTo) {
      const lectureWhere: any = {};
      if (filters.batchId) lectureWhere.batchId = filters.batchId;
      if (filters.subjectId) lectureWhere.subjectId = filters.subjectId;
      if (filters.teacherId) lectureWhere.teacherId = filters.teacherId;
      if (filters.dateFrom || filters.dateTo) {
        lectureWhere.scheduledAt = {
          ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
          ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
        };
      }
      where.lecture = lectureWhere;
    }

    const [total, present, absent, recovered, excused] = await Promise.all([
      prisma.attendanceRecord.count({ where }),
      prisma.attendanceRecord.count({ where: { ...where, status: 'PRESENT' } }),
      prisma.attendanceRecord.count({ where: { ...where, status: 'ABSENT' } }),
      prisma.attendanceRecord.count({ where: { ...where, status: 'RECOVERED' } }),
      prisma.attendanceRecord.count({ where: { ...where, status: 'EXCUSED' } }),
    ]);

    const scores = await prisma.attendanceRecord.aggregate({
      _avg: { finalScore: true, presenceScore: true, faceScore: true, visibilityScore: true, interactionScore: true },
      where,
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todayCount = await prisma.attendanceRecord.count({
      where: {
        ...where,
        lecture: {
          ...(where.lecture as any || {}),
          scheduledAt: { gte: today, lte: todayEnd },
        },
      },
    });

    const todayPresent = await prisma.attendanceRecord.count({
      where: {
        ...where,
        status: 'PRESENT',
        lecture: {
          ...(where.lecture as any || {}),
          scheduledAt: { gte: today, lte: todayEnd },
        },
      },
    });

    return {
      total,
      present,
      absent,
      recovered,
      excused,
      presentPercentage: total > 0 ? Math.round((present / total) * 100) : 0,
      absentPercentage: total > 0 ? Math.round((absent / total) * 100) : 0,
      recoveryPercentage: total > 0 ? Math.round((recovered / total) * 100) : 0,
      averageFinalScore: Math.round(scores._avg.finalScore || 0),
      averagePresenceScore: Math.round(scores._avg.presenceScore || 0),
      averageFaceScore: Math.round(scores._avg.faceScore || 0),
      averageVisibilityScore: Math.round(scores._avg.visibilityScore || 0),
      averageInteractionScore: Math.round(scores._avg.interactionScore || 0),
      todayTotal: todayCount,
      todayPresent,
    };
  }

  async getStudentAnalytics(studentId: string) {
    const [total, present, absent, recovered, excused] = await Promise.all([
      prisma.attendanceRecord.count({ where: { studentId } }),
      prisma.attendanceRecord.count({ where: { studentId, status: 'PRESENT' } }),
      prisma.attendanceRecord.count({ where: { studentId, status: 'ABSENT' } }),
      prisma.attendanceRecord.count({ where: { studentId, status: 'RECOVERED' } }),
      prisma.attendanceRecord.count({ where: { studentId, status: 'EXCUSED' } }),
    ]);

    const recent = await prisma.attendanceRecord.findMany({
      where: { studentId },
      include: attendanceInclude,
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return {
      total,
      present,
      absent,
      recovered,
      excused,
      presentPercentage: total > 0 ? Math.round(((present + recovered) / total) * 100) : 0,
      recent,
    };
  }

  async getRecoveryOpportunities(studentId: string) {
    const missed = await prisma.attendanceRecord.findMany({
      where: { studentId, status: 'ABSENT', isRecovered: false },
      include: {
        lecture: {
          select: { id: true, title: true, scheduledAt: true, recording: { select: { id: true, status: true, duration: true } } },
        },
      },
    });

    return missed.filter((a) => a.lecture?.recording?.status === 'AVAILABLE');
  }

  async getMonthlyTrends(year: number, month?: number) {
    const where: Prisma.AttendanceRecordWhereInput = {};
    if (month) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      where.lecture = { scheduledAt: { gte: start, lte: end } };
    } else {
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31, 23, 59, 59, 999);
      where.lecture = { scheduledAt: { gte: start, lte: end } };
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      select: { status: true, lecture: { select: { scheduledAt: true } }, createdAt: true },
    });

    const monthlyMap: Record<string, { total: number; present: number; recovered: number }> = {};
    records.forEach((r) => {
      const d = new Date(r.lecture?.scheduledAt || r.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyMap[key]) monthlyMap[key] = { total: 0, present: 0, recovered: 0 };
      monthlyMap[key].total++;
      if (r.status === 'PRESENT') monthlyMap[key].present++;
      if (r.status === 'RECOVERED') monthlyMap[key].recovered++;
    });

    return Object.entries(monthlyMap).map(([month, data]) => ({
      month,
      total: data.total,
      present: data.present,
      recovered: data.recovered,
      rate: data.total > 0 ? Math.round(((data.present + data.recovered) / data.total) * 100) : 0,
    })).sort((a, b) => a.month.localeCompare(b.month));
  }
}
