import { prisma } from '../../config/database';

export class DashboardRepository {
  async getAdminKPIs() {
    const [
      totalStudents, totalTeachers, totalCourses, totalSubjects, totalBatches,
      activeLiveClasses, totalAssignments, totalExams,
      attendanceStats, assignmentStats, examPassData, aiUsage,
    ] = await Promise.all([
      prisma.studentProfile.count({ where: { deletedAt: null } }),
      prisma.teacherProfile.count({ where: { deletedAt: null } }),
      prisma.course.count(),
      prisma.subject.count(),
      prisma.batch.count({ where: { deletedAt: null } }),
      prisma.lecture.count({ where: { status: 'LIVE' } }),
      prisma.assignment.count(),
      prisma.exam.count(),
      prisma.attendanceRecord.aggregate({ _avg: { finalScore: true } }),
      this.getAssignmentSubmissionStats(),
      this.getExamPassStats(),
      prisma.aIChatSession.count(),
    ]);

    return {
      totalStudents,
      totalTeachers,
      totalCourses,
      totalSubjects,
      totalBatches,
      activeLiveClasses,
      totalAssignments,
      totalExams,
      averageAttendance: Math.round((attendanceStats._avg.finalScore || 0) * 100) / 100,
      assignmentSubmissionRate: assignmentStats.submissionRate,
      passPercentage: examPassData.passPercentage,
      aiUsageCount: aiUsage,
    };
  }

  async getTeacherKPIs(userId: string) {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId } });
    const teacherId = teacher?.id;

    const [
      assignedSubjects, assignedBatches, totalResources,
      todayClasses, upcomingClasses,
      attendanceAvg, pendingReviews, upcomingExamsCount,
      studentScores, aiUsage,
    ] = await Promise.all([
      teacherId ? prisma.teacherSubject.count({ where: { teacherId } }) : 0,
      teacherId ? prisma.batchTeacher.count({ where: { teacherId } }) : 0,
      teacherId ? prisma.resource.count({ where: { teacherId } }) : 0,
      teacherId ? prisma.lecture.count({
        where: { teacherId, scheduledAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lte: new Date(new Date().setHours(23, 59, 59, 999)) } },
      }) : 0,
      teacherId ? prisma.lecture.count({
        where: { teacherId, scheduledAt: { gte: new Date() } },
      }) : 0,
      teacherId ? prisma.attendanceRecord.aggregate({
        where: { lecture: { teacherId } },
        _avg: { finalScore: true },
      }) : { _avg: { finalScore: 0 } },
      teacherId ? prisma.assignmentSubmission.count({
        where: { assignment: { teacherId }, status: 'SUBMITTED' },
      }) : 0,
      teacherId ? prisma.exam.count({ where: { teacherId, startDate: { gte: new Date() } } }) : 0,
      this.getTeacherStudentScores(teacherId),
      prisma.aIChatSession.count({ where: { userId } }),
    ]);

    const avgScore = studentScores.length > 0
      ? Math.round(studentScores.reduce((a: number, b: number) => a + b, 0) / studentScores.length * 100) / 100
      : 0;

    return {
      assignedSubjects,
      assignedBatches,
      todayClasses,
      upcomingClasses,
      averageAttendance: Math.round((attendanceAvg._avg.finalScore || 0) * 100) / 100,
      pendingAssignmentReviews: pendingReviews,
      upcomingExams: upcomingExamsCount,
      averageStudentScore: avgScore,
      totalResourcesUploaded: totalResources,
      aiUsageCount: aiUsage,
    };
  }

  async getStudentKPIs(userId: string) {
    const student = await prisma.studentProfile.findUnique({ where: { userId } });
    const studentId = student?.id;

    const [
      attendanceStats, assignmentSubmissions, assignmentTotal,
      upcomingExamsCount, avgScoreData, recordingsCount,
      downloadsCount, notificationsCount, aiUsage,
    ] = await Promise.all([
      studentId ? prisma.attendanceRecord.findMany({
        where: { studentId },
        select: { finalScore: true },
      }) : [],
      studentId ? prisma.assignmentSubmission.findMany({
        where: { studentId, status: { in: ['SUBMITTED', 'GRADED'] } },
      }) : [],
      studentId ? prisma.assignment.count({ where: { batch: { students: { some: { studentId } } } } }) : 0,
      studentId ? prisma.exam.count({ where: { startDate: { gte: new Date() } } }) : 0,
      studentId ? prisma.assignmentSubmission.aggregate({
        where: { studentId, marks: { not: null } },
        _avg: { marks: true },
      }) : { _avg: { marks: null } },
      prisma.recording.count({ where: { status: 'AVAILABLE' } }),
      studentId ? prisma.download.count({ where: { userId } }) : 0,
      prisma.notification.count({ where: { userId, status: 'UNREAD' } }),
      prisma.aIChatSession.count({ where: { userId } }),
    ]);

    const presentCount = attendanceStats.filter(a => a.finalScore >= 50).length;
    const attendancePercent = attendanceStats.length > 0
      ? Math.round((presentCount / attendanceStats.length) * 10000) / 100
      : 0;

    const avgScoreVal = avgScoreData._avg?.marks ?? 0;

    return {
      attendancePercentage: attendancePercent,
      assignmentsPending: Math.max(0, assignmentTotal - assignmentSubmissions.length),
      assignmentsCompleted: assignmentSubmissions.length,
      upcomingExams: upcomingExamsCount,
      averageScore: Math.round(avgScoreVal * 100) / 100,
      recordedLecturesAvailable: recordingsCount,
      downloadedResources: downloadsCount,
      recentNotifications: notificationsCount,
      aiQuestionsAsked: aiUsage,
    };
  }

  async getAdminWidgets() {
    const [instituteStats, recentActivities, upcomingEvents, lowAttendance, systemStatus] = await Promise.all([
      this.getInstituteStats(),
      this.getRecentActivities(),
      this.getUpcomingEvents(),
      this.getLowAttendanceAlerts(),
      this.getSystemStatus(),
    ]);

    return {
      instituteStats,
      attendanceTrends: await this.getAttendanceTrends(),
      examTrends: await this.getExamTrends(),
      assignmentTrends: await this.getAssignmentTrends(),
      recentActivities,
      upcomingEvents,
      lowAttendanceAlerts: lowAttendance,
      systemStatus,
      communicationTrends: await this.getCommunicationTrends(),
      aiUsageTrends: await this.getAIUsageTrends(),
    };
  }

  async getTeacherWidgets(userId: string) {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId } });
    const teacherId = teacher?.id;

    if (!teacherId) return null;

    const [todaySchedule, attendanceTrends, resourceAnalytics] = await Promise.all([
      this.getTeacherSchedule(teacherId),
      this.getTeacherAttendanceTrends(teacherId),
      this.getResourceAnalytics(teacherId),
    ]);

    return {
      todaySchedule,
      attendanceTrends,
      assignmentStats: await this.getTeacherAssignmentStats(teacherId),
      examStats: await this.getTeacherExamStats(teacherId),
      studentPerformance: await this.getTeacherTopStudents(teacherId),
      recentNotices: await this.getRecentNotices(),
      upcomingDeadlines: await this.getTeacherDeadlines(teacherId),
      resourceAnalytics,
    };
  }

  async getStudentWidgets(userId: string) {
    const student = await prisma.studentProfile.findUnique({ where: { userId }, include: { batches: { take: 1, select: { batchId: true } } } });
    const studentId = student?.id;
    const batchId = student?.batches?.[0]?.batchId;

    if (!studentId) return null;

    return {
      todayClasses: await this.getStudentTodayClasses(batchId),
      upcomingClasses: await this.getStudentUpcomingClasses(batchId),
      attendanceTrends: await this.getStudentAttendanceTrends(studentId),
      assignmentDeadlines: await this.getStudentAssignmentDeadlines(studentId, batchId),
      examCalendar: await this.getStudentExams(batchId),
      recentNotices: await this.getRecentNotices(),
      learningProgress: await this.getLearningProgress(studentId, batchId),
      studyAnalytics: { totalStudyHours: 0, completedResources: 0, quizScores: [] },
    };
  }

  // ─── Analytics ────────────────────────────────────────────────

  async getAttendanceAnalytics(_filters: any) {
    const records = await prisma.attendanceRecord.findMany({
      include: { lecture: { include: { batch: true } } },
    });

    const total = records.length;
    const present = records.filter(r => r.finalScore >= 50).length;
    const absent = total - present;
    const recovered = records.filter(r => r.isRecovered).length;

    return {
      overall: { total, present, absent, recovered },
      trends: [],
      byDepartment: [],
      byBatch: [],
      lowAttendance: [],
    };
  }

  async getAssignmentAnalytics(_filters: any) {
    const submissions = await prisma.assignmentSubmission.findMany({
      include: { assignment: { include: { subject: true, teacher: { include: { user: true } } } } },
    });

    const total = submissions.length;
    const submitted = submissions.filter(s => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED').length;
    const notSubmitted = submissions.filter(s => s.status === 'NOT_SUBMITTED').length;
    const late = submissions.filter(s => s.isLate).length;
    const scoredSubs = submissions.filter(s => s.marks !== null);
    const avgScore = scoredSubs.length > 0
      ? scoredSubs.reduce((a, s) => a + (s.marks || 0), 0) / scoredSubs.length
      : 0;

    return {
      overall: { total, submitted, pending: notSubmitted, late, averageScore: Math.round(avgScore * 100) / 100 },
      trends: [],
      bySubject: [],
      byTeacher: [],
    };
  }

  async getExamAnalytics(_filters: any) {
    const exams = await prisma.exam.findMany({
      include: { attempts: { select: { score: true, totalMarks: true, status: true } } },
    });

    const total = exams.length;
    let passCount = 0;
    let failCount = 0;
    let totalScore = 0;
    let scoredCount = 0;

    for (const exam of exams) {
      for (const attempt of exam.attempts) {
        if (attempt.score !== null && attempt.totalMarks !== null && attempt.totalMarks > 0) {
          const percent = (attempt.score / attempt.totalMarks) * 100;
          if (percent >= 40) passCount++;
          else failCount++;
          totalScore += attempt.score;
          scoredCount++;
        }
      }
    }

    const passPercentage = scoredCount > 0 ? Math.round((passCount / scoredCount) * 10000) / 100 : 0;
    const averageScore = scoredCount > 0 ? Math.round((totalScore / scoredCount) * 100) / 100 : 0;

    return {
      overall: { total, passCount, failCount, passPercentage, averageScore },
      trends: [],
      bySubject: [],
      topPerformers: [],
    };
  }

  async getLectureAnalytics(_filters: any) {
    const lectures = await prisma.lecture.findMany({
      select: { id: true, duration: true, scheduledAt: true, title: true, teacherId: true, status: true },
    });

    const total = lectures.length;
    const avgDuration = lectures.reduce((a, l) => a + (l.duration || 0), 0) / (total || 1);

    const lectureIds = lectures.map(l => l.id);
    const attendanceCounts = lectureIds.length > 0
      ? await prisma.attendanceRecord.groupBy({ by: ['lectureId'], _count: { id: true }, where: { lectureId: { in: lectureIds } } })
      : [];
    const countMap = new Map(attendanceCounts.map(a => [a.lectureId, a._count.id]));
    const avgAttendance = lectures.reduce((a, l) => a + (countMap.get(l.id) || 0), 0) / (total || 1);

    return {
      overall: { total, averageDuration: Math.round(avgDuration), averageAttendance: Math.round(avgAttendance * 100) / 100 },
      trends: [],
      byTeacher: [],
      topRecordings: [],
    };
  }

  async getCommunicationAnalytics() {
    const [notices, notifications] = await Promise.all([
      prisma.notice.findMany({ select: { status: true, id: true } }),
      prisma.notification.findMany({ select: { status: true, id: true } }),
    ]);

    const publishedNotices = notices.filter(n => n.status === 'PUBLISHED').length;
    const readNotifs = notifications.filter(n => n.status === 'READ').length;

    return {
      notices: { total: notices.length, published: publishedNotices, readPercentage: notices.length > 0 ? Math.round((publishedNotices / notices.length) * 100) : 0 },
      notifications: { total: notifications.length, sent: notifications.length, readPercentage: notifications.length > 0 ? Math.round((readNotifs / notifications.length) * 100) : 0 },
      trends: [],
    };
  }

  async getSystemAnalytics() {
    return {
      storage: { used: 0, total: 0, percentage: 0 },
      services: [
        { name: 'Database', status: 'healthy', uptime: 100 },
        { name: 'Redis', status: 'healthy', uptime: 100 },
        { name: 'Queue', status: 'healthy', uptime: 100 },
      ],
      queueStats: [
        { queue: 'email', waiting: 0, active: 0, failed: 0 },
        { queue: 'notification', waiting: 0, active: 0, failed: 0 },
        { queue: 'report', waiting: 0, active: 0, failed: 0 },
      ],
      apiStats: { totalRequests: 0, averageResponseTime: 0, errorRate: 0 },
    };
  }

  // ─── Reports ──────────────────────────────────────────────────

  async findAllReports(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.search) where.name = { contains: query.search, mode: 'insensitive' };
    if (query.type && query.type !== 'ALL') where.type = query.type;
    if (query.status && query.status !== 'ALL') where.status = query.status;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    const [data, total] = await Promise.all([
      prisma.report.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { user: { select: { username: true } } } }),
      prisma.report.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async createReport(data: any) {
    return prisma.report.create({ data });
  }

  async findReportById(id: string) {
    return prisma.report.findUnique({ where: { id } });
  }

  async updateReport(id: string, data: any) {
    return prisma.report.update({ where: { id }, data });
  }

  async deleteReport(id: string) {
    return prisma.report.delete({ where: { id } });
  }

  // ─── Scheduled Reports ────────────────────────────────────────

  async findScheduledReports(userId?: string) {
    const where: any = {};
    if (userId) where.userId = userId;
    return prisma.scheduledReport.findMany({
      where,
      orderBy: { nextRunAt: 'asc' },
    });
  }

  async createScheduledReport(data: any) {
    return prisma.scheduledReport.create({ data });
  }

  async deleteScheduledReport(id: string) {
    return prisma.scheduledReport.delete({ where: { id } });
  }

  // ─── Private helpers ──────────────────────────────────────────

  private async getAssignmentSubmissionStats() {
    const submissions = await prisma.assignmentSubmission.findMany({ select: { status: true } });
    const total = submissions.length;
    const submitted = submissions.filter(s => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED').length;
    return { submissionRate: total > 0 ? Math.round((submitted / total) * 100) : 0 };
  }

  private async getExamPassStats() {
    const exams = await prisma.exam.findMany({
      include: { attempts: { select: { score: true, totalMarks: true } } },
    });
    const scores: { obtained: number; total: number }[] = [];
    for (const exam of exams) {
      for (const attempt of exam.attempts) {
        if (attempt.score !== null && attempt.totalMarks !== null && attempt.totalMarks > 0) {
          scores.push({ obtained: attempt.score, total: attempt.totalMarks });
        }
      }
    }
    const passCount = scores.filter(s => (s.obtained / s.total) * 100 >= 40).length;
    return { passPercentage: scores.length > 0 ? Math.round((passCount / scores.length) * 100) : 0 };
  }

  private async getTeacherStudentScores(teacherId: string | undefined): Promise<number[]> {
    if (!teacherId) return [];
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignment: { teacherId }, marks: { not: null } },
      select: { marks: true },
    });
    return submissions.map(s => s.marks || 0);
  }

  private async getInstituteStats() {
    const [students, teachers, courses, batches] = await Promise.all([
      prisma.studentProfile.count({ where: { deletedAt: null } }),
      prisma.teacherProfile.count({ where: { deletedAt: null } }),
      prisma.course.count(),
      prisma.batch.count({ where: { deletedAt: null } }),
    ]);
    return [
      { name: 'Students', value: students },
      { name: 'Teachers', value: teachers },
      { name: 'Courses', value: courses },
      { name: 'Batches', value: batches },
    ];
  }

  private async getAttendanceTrends() {
    const records = await prisma.attendanceRecord.findMany({
      take: 200,
      orderBy: { createdAt: 'desc' },
      select: { finalScore: true, createdAt: true },
    });
    const grouped: Record<string, { present: number; absent: number }> = {};
    for (const r of records) {
      const date = r.createdAt.toISOString().slice(0, 10);
      if (!grouped[date]) grouped[date] = { present: 0, absent: 0 };
      if (r.finalScore >= 50) grouped[date].present++;
      else grouped[date].absent++;
    }
    return Object.entries(grouped).slice(-14).map(([date, d]) => ({ date, present: d.present, absent: d.absent }));
  }

  private async getExamTrends() {
    const exams = await prisma.exam.findMany({
      take: 30,
      orderBy: { startDate: 'desc' },
      select: { id: true, startDate: true, totalMarks: true },
    });
    const examIds = exams.map(e => e.id);
    const attempts = examIds.length > 0
      ? await prisma.examAttempt.findMany({ where: { examId: { in: examIds } }, select: { examId: true, score: true, totalMarks: true } })
      : [];
    const examAttemptsMap = new Map<string, { score: number | null; totalMarks: number | null }[]>();
    for (const a of attempts) {
      const arr = examAttemptsMap.get(a.examId) || [];
      arr.push(a);
      examAttemptsMap.set(a.examId, arr);
    }
    return exams.slice(0, 14).map(e => {
      const examAttempts = examAttemptsMap.get(e.id) || [];
      const pass = examAttempts.filter(a => a.score !== null && a.totalMarks !== null && a.totalMarks > 0 && (a.score! / a.totalMarks!) * 100 >= 40).length;
      const fail = examAttempts.filter(a => a.score !== null && a.totalMarks !== null && a.totalMarks > 0 && (a.score! / a.totalMarks!) * 100 < 40).length;
      return { date: e.startDate?.toISOString().slice(0, 10) || '', pass, fail };
    });
  }

  private async getAssignmentTrends() {
    const submissions = await prisma.assignmentSubmission.findMany({
      take: 200,
      orderBy: { submittedAt: 'desc' },
      select: { status: true, submittedAt: true },
    });
    const grouped: Record<string, { submitted: number; pending: number }> = {};
    for (const s of submissions) {
      const date = s.submittedAt?.toISOString().slice(0, 10) || 'unknown';
      if (!grouped[date]) grouped[date] = { submitted: 0, pending: 0 };
      if (s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED' || s.status === 'UNDER_REVIEW') grouped[date].submitted++;
      else grouped[date].pending++;
    }
    return Object.entries(grouped).filter(([d]) => d !== 'unknown').slice(-14).map(([date, d]) => ({ date, submitted: d.submitted, pending: d.pending }));
  }

  private async getCommunicationTrends() {
    const notices = await prisma.notice.findMany({ take: 30, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
    const notifications = await prisma.notification.findMany({ take: 30, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
    const grouped: Record<string, { notices: number; notifications: number }> = {};
    for (const n of notices) {
      const date = n.createdAt.toISOString().slice(0, 10);
      if (!grouped[date]) grouped[date] = { notices: 0, notifications: 0 };
      grouped[date].notices++;
    }
    for (const n of notifications) {
      const date = n.createdAt.toISOString().slice(0, 10);
      if (!grouped[date]) grouped[date] = { notices: 0, notifications: 0 };
      grouped[date].notifications++;
    }
    return Object.entries(grouped).slice(-14).map(([date, d]) => ({ date, notices: d.notices, notifications: d.notifications }));
  }

  private async getAIUsageTrends() {
    const sessions = await prisma.aIChatSession.findMany({ take: 30, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
    const grouped: Record<string, number> = {};
    for (const s of sessions) {
      const date = s.createdAt.toISOString().slice(0, 10);
      grouped[date] = (grouped[date] || 0) + 1;
    }
    return Object.entries(grouped).slice(-14).map(([date, count]) => ({ date, count }));
  }

  private async getRecentActivities() {
    const logs = await prisma.activityLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { username: true } } },
    });
    return logs.map(l => ({
      action: l.action,
      entity: l.entityType || '',
      user: l.user?.username || 'System',
      date: l.createdAt.toISOString(),
    }));
  }

  private async getUpcomingEvents() {
    const events: { type: string; title: string; date: string }[] = [];

    const lectures = await prisma.lecture.findMany({
      where: { scheduledAt: { gte: new Date() } },
      take: 5, orderBy: { scheduledAt: 'asc' },
      select: { title: true, scheduledAt: true },
    });
    for (const l of lectures) {
      events.push({ type: 'LECTURE', title: l.title, date: l.scheduledAt?.toISOString() || '' });
    }

    const exams = await prisma.exam.findMany({
      where: { startDate: { gte: new Date() } },
      take: 5, orderBy: { startDate: 'asc' },
      select: { title: true, startDate: true },
    });
    for (const e of exams) {
      events.push({ type: 'EXAM', title: e.title, date: e.startDate?.toISOString() || '' });
    }

    return events.slice(0, 10);
  }

  private async getLowAttendanceAlerts() {
    const attendanceData = await prisma.attendanceRecord.groupBy({
      by: ['studentId'],
      _avg: { finalScore: true },
      _count: { id: true },
    });

    const studentIds = attendanceData.map(a => a.studentId);
    const students = studentIds.length > 0
      ? await prisma.studentProfile.findMany({ where: { id: { in: studentIds }, deletedAt: null }, select: { id: true, user: { select: { username: true } } } })
      : [];
    const studentMap = new Map(students.map(s => [s.id, s.user?.username || 'Unknown']));

    return attendanceData
      .map(a => {
        const total = a._count.id;
        const present = a._avg.finalScore !== null && a._avg.finalScore >= 50 ? total : 0;
        const avg = a._avg.finalScore || 0;
        const pct = total > 0 ? (avg >= 50 ? (present / total) * 100 : 0) : 100;
        return { studentName: studentMap.get(a.studentId) || 'Unknown', percentage: Math.round(pct * 100) / 100 };
      })
      .filter(s => s.percentage < 75)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 10);
  }

  private async getSystemStatus() {
    return [
      { service: 'Database', status: 'healthy' },
      { service: 'Redis', status: 'healthy' },
      { service: 'Queue', status: 'healthy' },
      { service: 'Storage', status: 'healthy' },
    ];
  }

  private async getTeacherSchedule(teacherId: string) {
    const lectures = await prisma.lecture.findMany({
      where: {
        teacherId,
        scheduledAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lte: new Date(new Date().setHours(23, 59, 59, 999)) },
      },
      orderBy: { scheduledAt: 'asc' },
      include: { batch: { select: { name: true } } },
    });
    return lectures.map(l => ({
      title: l.title,
      time: l.scheduledAt?.toISOString().slice(11, 16) || '',
      batch: l.batch?.name || '',
    }));
  }

  private async getTeacherAttendanceTrends(teacherId: string) {
    const records = await prisma.attendanceRecord.findMany({
      where: { lecture: { teacherId } },
      take: 200, orderBy: { createdAt: 'desc' },
      select: { finalScore: true, createdAt: true },
    });
    const grouped: Record<string, { present: number; absent: number }> = {};
    for (const r of records) {
      const date = r.createdAt.toISOString().slice(0, 10);
      if (!grouped[date]) grouped[date] = { present: 0, absent: 0 };
      if (r.finalScore >= 50) grouped[date].present++;
      else grouped[date].absent++;
    }
    return Object.entries(grouped).slice(-14).map(([date, d]) => ({ date, present: d.present, absent: d.absent }));
  }

  private async getTeacherAssignmentStats(teacherId: string) {
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignment: { teacherId } },
      include: { assignment: { select: { totalMarks: true } } },
    });
    return {
      total: submissions.length,
      submitted: submissions.filter(s => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED').length,
      pending: submissions.filter(s => s.status === 'NOT_SUBMITTED').length,
      late: submissions.filter(s => s.isLate).length,
    };
  }

  private async getTeacherExamStats(teacherId: string) {
    const exams = await prisma.exam.findMany({
      where: { teacherId },
      include: { attempts: { select: { score: true, totalMarks: true } } },
    });
    const total = exams.reduce((a, e) => a + e.attempts.length, 0);
    let passCount = 0;
    let failCount = 0;
    let totalScore = 0;
    let scoredCount = 0;
    for (const exam of exams) {
      for (const attempt of exam.attempts) {
        if (attempt.score !== null && attempt.totalMarks !== null && attempt.totalMarks > 0) {
          if ((attempt.score / attempt.totalMarks) * 100 >= 40) passCount++;
          else failCount++;
          totalScore += attempt.score;
          scoredCount++;
        }
      }
    }
    return {
      total,
      averageScore: scoredCount > 0 ? Math.round((totalScore / scoredCount) * 100) / 100 : 0,
      passCount,
      failCount,
    };
  }

  private async getTeacherTopStudents(teacherId: string) {
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignment: { teacherId }, marks: { not: null } },
      include: { student: { include: { user: { select: { username: true } } } } },
    });
    const grouped: Record<string, { total: number; count: number }> = {};
    for (const s of submissions) {
      const name = s.student?.user?.username || 'Unknown';
      if (!grouped[name]) grouped[name] = { total: 0, count: 0 };
      grouped[name].total += s.marks || 0;
      grouped[name].count++;
    }
    return Object.entries(grouped)
      .map(([studentName, d]) => ({ studentName, averageScore: Math.round((d.total / d.count) * 100) / 100 }))
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 10);
  }

  private async getRecentNotices() {
    const notices = await prisma.notice.findMany({
      where: { status: 'PUBLISHED' },
      take: 5, orderBy: { createdAt: 'desc' },
      select: { title: true, createdAt: true },
    });
    return notices.map(n => ({ title: n.title, date: n.createdAt.toISOString() }));
  }

  private async getTeacherDeadlines(teacherId: string) {
    const deadlines: { type: string; title: string; dueDate: string }[] = [];
    const assignments = await prisma.assignment.findMany({
      where: { teacherId, dueDate: { gte: new Date() } },
      take: 5, orderBy: { dueDate: 'asc' },
      select: { title: true, dueDate: true },
    });
    for (const a of assignments) {
      deadlines.push({ type: 'ASSIGNMENT', title: a.title, dueDate: a.dueDate?.toISOString() || '' });
    }
    const exams = await prisma.exam.findMany({
      where: { teacherId, startDate: { gte: new Date() } },
      take: 5, orderBy: { startDate: 'asc' },
      select: { title: true, startDate: true },
    });
    for (const e of exams) {
      deadlines.push({ type: 'EXAM', title: e.title, dueDate: e.startDate?.toISOString() || '' });
    }
    return deadlines.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 10);
  }

  private async getResourceAnalytics(teacherId: string) {
    const resources = await prisma.resource.findMany({ where: { teacherId }, select: { fileType: true } });
    const byType: Record<string, number> = {};
    for (const r of resources) {
      byType[r.fileType] = (byType[r.fileType] || 0) + 1;
    }
    return { total: resources.length, byType: Object.entries(byType).map(([type, count]) => ({ type, count })) };
  }

  private async getStudentTodayClasses(batchId: string | undefined) {
    if (!batchId) return [];
    const lectures = await prisma.lecture.findMany({
      where: {
        batchId,
        scheduledAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lte: new Date(new Date().setHours(23, 59, 59, 999)) },
      },
      orderBy: { scheduledAt: 'asc' },
      include: { subject: { select: { name: true } } },
    });
    return lectures.map(l => ({
      title: l.title,
      time: l.scheduledAt?.toISOString().slice(11, 16) || '',
      subject: l.subject?.name || '',
    }));
  }

  private async getStudentUpcomingClasses(batchId: string | undefined) {
    if (!batchId) return [];
    const lectures = await prisma.lecture.findMany({
      where: { batchId, scheduledAt: { gt: new Date() } },
      take: 5, orderBy: { scheduledAt: 'asc' },
      include: { subject: { select: { name: true } } },
    });
    return lectures.map(l => ({
      title: l.title,
      time: l.scheduledAt?.toISOString().slice(11, 16) || '',
      subject: l.subject?.name || '',
    }));
  }

  private async getStudentAttendanceTrends(studentId: string) {
    const records = await prisma.attendanceRecord.findMany({
      where: { studentId },
      take: 30, orderBy: { createdAt: 'desc' },
      select: { finalScore: true, createdAt: true },
    });
    return records.map(r => ({
      date: r.createdAt.toISOString().slice(0, 10),
      status: r.finalScore >= 50 ? 'PRESENT' : 'ABSENT',
    }));
  }

  private async getStudentAssignmentDeadlines(studentId: string, batchId: string | undefined) {
    if (!batchId) return [];
    const assignments = await prisma.assignment.findMany({
      where: { batchId },
      take: 10, orderBy: { dueDate: 'asc' },
      select: { id: true, title: true, dueDate: true },
    });
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { studentId, assignmentId: { in: assignments.map(a => a.id) } },
      select: { assignmentId: true, status: true },
    });
    const submittedIds = new Set(submissions.filter(s => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED' || s.status === 'UNDER_REVIEW').map(s => s.assignmentId));
    return assignments.map(a => ({
      title: a.title,
      dueDate: a.dueDate?.toISOString() || '',
      status: submittedIds.has(a.id) ? 'COMPLETED' : 'PENDING',
    }));
  }

  private async getStudentExams(batchId: string | undefined) {
    if (!batchId) return [];
    const exams = await prisma.exam.findMany({
      where: { batchId },
      take: 10, orderBy: { startDate: 'asc' },
      select: { title: true, startDate: true, subject: { select: { name: true } } },
    });
    return exams.map(e => ({
      title: e.title,
      date: e.startDate?.toISOString() || '',
      subject: e.subject?.name || '',
    }));
  }

  private async getLearningProgress(studentId: string, batchId: string | undefined) {
    if (!batchId) return [];

    const subjects = await prisma.subject.findMany({
      where: { batches: { some: { batchId } } },
      select: { id: true, name: true },
    });

    const subjectIds = subjects.map(s => s.id);
    const chapterCounts = subjectIds.length > 0
      ? await prisma.chapter.groupBy({ by: ['subjectId'], _count: { id: true }, where: { subjectId: { in: subjectIds } } })
      : [];
    const subjectChapterCount = new Map(chapterCounts.map(c => [c.subjectId, c._count.id]));

    const submissions = await prisma.assignmentSubmission.findMany({
      where: { studentId },
      select: { assignment: { select: { subjectId: true } } },
    });
    const completedBySubject: Record<string, number> = {};
    for (const s of submissions) {
      if (s.assignment.subjectId) {
        completedBySubject[s.assignment.subjectId] = (completedBySubject[s.assignment.subjectId] || 0) + 1;
      }
    }

    return subjects.map(s => ({
      subject: s.name,
      completed: completedBySubject[s.id] || 0,
      total: subjectChapterCount.get(s.id) || 1,
    }));
  }
}
