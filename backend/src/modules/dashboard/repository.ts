import { prisma } from '../../config/database';

export class DashboardRepository {
  async getAdminDashboardData() {
    const now = new Date();

    const [
      totalStudents,
      totalTeachers,
      totalCourses,
      totalSubjects,
      totalBatches,
      activeLiveClasses,
      totalAssignments,
      totalExams,
      attendanceStats,
      attendanceRecords,
      allSubmissions,
      allExams,
      aiUsage,
      aiSessions,
      recentLogs,
      upcomingLectures,
      lowAttendanceGrouped,
      recentNotices,
      recentNotifications,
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
      prisma.attendanceRecord.findMany({
        take: 200,
        orderBy: { createdAt: 'desc' },
        select: { finalScore: true, createdAt: true },
      }),
      prisma.assignmentSubmission.findMany({
        orderBy: { submittedAt: 'desc' },
        select: { status: true, submittedAt: true },
      }),
      prisma.exam.findMany({
        orderBy: { startDate: 'desc' },
        select: {
          id: true,
          title: true,
          startDate: true,
          totalMarks: true,
          attempts: { select: { score: true, totalMarks: true } },
        },
      }),
      prisma.aIChatSession.count(),
      prisma.aIChatSession.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
      prisma.activityLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { username: true } } },
      }),
      prisma.lecture.findMany({
        where: { scheduledAt: { gte: now } },
        take: 5,
        orderBy: { scheduledAt: 'asc' },
        select: { title: true, scheduledAt: true },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['studentId'],
        _avg: { finalScore: true },
        _count: { id: true },
      }),
      prisma.notice.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
      prisma.notification.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    const lowStudentIds = lowAttendanceGrouped
      .filter((a) => (a._avg.finalScore ?? 0) < 75)
      .map((a) => a.studentId);

    const lowStudents = lowStudentIds.length > 0
      ? await prisma.studentProfile.findMany({
          where: { id: { in: lowStudentIds }, deletedAt: null },
          select: { id: true, user: { select: { username: true } } },
        })
      : [];
    const studentMap = new Map(lowStudents.map((s) => [s.id, s.user?.username || 'Unknown']));

    // Assignment submission KPI + trend
    const totalSubs = allSubmissions.length;
    const submittedCount = allSubmissions.filter(
      (s) => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED',
    ).length;
    const submissionRate = totalSubs > 0 ? Math.round((submittedCount / totalSubs) * 100) : 0;

    const assignmentGrouped: Record<string, { submitted: number; pending: number }> = {};
    for (const s of allSubmissions.slice(0, 200)) {
      const date = s.submittedAt?.toISOString().slice(0, 10) || 'unknown';
      if (date === 'unknown') continue;
      if (!assignmentGrouped[date]) assignmentGrouped[date] = { submitted: 0, pending: 0 };
      if (
        s.status === 'SUBMITTED' ||
        s.status === 'GRADED' ||
        s.status === 'LATE_SUBMITTED' ||
        s.status === 'UNDER_REVIEW'
      ) {
        assignmentGrouped[date].submitted++;
      } else {
        assignmentGrouped[date].pending++;
      }
    }
    const assignmentTrends = Object.entries(assignmentGrouped)
      .slice(-14)
      .map(([date, d]) => ({ date, submitted: d.submitted, pending: d.pending }));

    // Exam pass KPI + trend + upcoming exam events
    let scoredExamAttempts = 0;
    let passedExamAttempts = 0;
    const examTrends = allExams.slice(0, 14).map((e) => {
      let pass = 0;
      let fail = 0;
      for (const a of e.attempts) {
        if (a.score !== null && a.totalMarks !== null && a.totalMarks > 0) {
          if ((a.score / a.totalMarks) * 100 >= 40) pass++;
          else fail++;
        }
      }
      return { date: e.startDate?.toISOString().slice(0, 10) || '', pass, fail };
    });

    for (const e of allExams) {
      for (const a of e.attempts) {
        if (a.score !== null && a.totalMarks !== null && a.totalMarks > 0) {
          scoredExamAttempts++;
          if ((a.score / a.totalMarks) * 100 >= 40) passedExamAttempts++;
        }
      }
    }
    const passPercentage = scoredExamAttempts > 0
      ? Math.round((passedExamAttempts / scoredExamAttempts) * 100)
      : 0;

    // Attendance trends
    const attendanceGrouped: Record<string, { present: number; absent: number }> = {};
    for (const r of attendanceRecords) {
      const date = r.createdAt.toISOString().slice(0, 10);
      if (!attendanceGrouped[date]) attendanceGrouped[date] = { present: 0, absent: 0 };
      if (r.finalScore >= 50) attendanceGrouped[date].present++;
      else attendanceGrouped[date].absent++;
    }
    const attendanceTrends = Object.entries(attendanceGrouped)
      .slice(-14)
      .map(([date, d]) => ({ date, present: d.present, absent: d.absent }));

    // Upcoming events (lectures + exams)
    const upcomingExamEvents = allExams
      .filter((e) => e.startDate && e.startDate >= now)
      .sort((a, b) => (a.startDate?.getTime() || 0) - (b.startDate?.getTime() || 0))
      .slice(0, 5)
      .map((e) => ({ type: 'EXAM', title: e.title, date: e.startDate?.toISOString() || '' }));

    const upcomingEvents = [
      ...upcomingLectures.map((l) => ({
        type: 'LECTURE',
        title: l.title,
        date: l.scheduledAt?.toISOString() || '',
      })),
      ...upcomingExamEvents,
    ].slice(0, 10);

    // Low attendance alerts
    const lowAttendanceAlerts = lowAttendanceGrouped
      .filter((a) => (a._avg.finalScore ?? 0) < 75 && studentMap.has(a.studentId))
      .map((a) => ({
        studentName: studentMap.get(a.studentId) || 'Unknown',
        percentage: Math.round((a._avg.finalScore ?? 0) * 100) / 100,
      }))
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 10);

    // Communication trends
    const commGrouped: Record<string, { notices: number; notifications: number }> = {};
    for (const n of recentNotices) {
      const date = n.createdAt.toISOString().slice(0, 10);
      if (!commGrouped[date]) commGrouped[date] = { notices: 0, notifications: 0 };
      commGrouped[date].notices++;
    }
    for (const n of recentNotifications) {
      const date = n.createdAt.toISOString().slice(0, 10);
      if (!commGrouped[date]) commGrouped[date] = { notices: 0, notifications: 0 };
      commGrouped[date].notifications++;
    }
    const communicationTrends = Object.entries(commGrouped)
      .slice(-14)
      .map(([date, d]) => ({ date, notices: d.notices, notifications: d.notifications }));

    // AI usage trends
    const aiGrouped: Record<string, number> = {};
    for (const s of aiSessions) {
      const date = s.createdAt.toISOString().slice(0, 10);
      aiGrouped[date] = (aiGrouped[date] || 0) + 1;
    }
    const aiUsageTrends = Object.entries(aiGrouped)
      .slice(-14)
      .map(([date, count]) => ({ date, count }));

    return {
      kpis: {
        totalStudents,
        totalTeachers,
        totalCourses,
        totalSubjects,
        totalBatches,
        activeLiveClasses,
        totalAssignments,
        totalExams,
        averageAttendance: Math.round((attendanceStats._avg.finalScore || 0) * 100) / 100,
        assignmentSubmissionRate: submissionRate,
        passPercentage,
        aiUsageCount: aiUsage,
      },
      widgets: {
        instituteStats: [
          { name: 'Students', value: totalStudents },
          { name: 'Teachers', value: totalTeachers },
          { name: 'Courses', value: totalCourses },
          { name: 'Batches', value: totalBatches },
        ],
        attendanceTrends,
        examTrends,
        assignmentTrends,
        recentActivities: recentLogs.map((l) => ({
          action: l.action,
          entity: l.entityType || '',
          user: l.user?.username || 'System',
          date: l.createdAt.toISOString(),
        })),
        upcomingEvents,
        lowAttendanceAlerts,
        systemStatus: [
          { service: 'Database', status: 'healthy' },
          { service: 'Redis', status: 'healthy' },
          { service: 'Queue', status: 'healthy' },
          { service: 'Storage', status: 'healthy' },
        ],
        communicationTrends,
        aiUsageTrends,
      },
    };
  }

  async getTeacherDashboardData(userId: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    const teacherId = teacher?.id;

    if (!teacherId) {
      const aiUsageCount = await prisma.aIChatSession.count({ where: { userId } });
      return {
        kpis: {
          assignedSubjects: 0,
          assignedBatches: 0,
          todayClasses: 0,
          upcomingClasses: 0,
          averageAttendance: 0,
          pendingAssignmentReviews: 0,
          upcomingExams: 0,
          averageStudentScore: 0,
          totalResourcesUploaded: 0,
          aiUsageCount,
        },
        widgets: null,
      };
    }

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const [
      assignedSubjects,
      assignedBatches,
      todayLectures,
      upcomingClasses,
      attendanceAvg,
      attendanceRecords,
      submissions,
      exams,
      resources,
      upcomingAssignments,
      recentNotices,
      aiUsage,
    ] = await Promise.all([
      prisma.teacherSubject.count({ where: { teacherId } }),
      prisma.batchTeacher.count({ where: { teacherId } }),
      prisma.lecture.findMany({
        where: { teacherId, scheduledAt: { gte: startOfDay, lte: endOfDay } },
        orderBy: { scheduledAt: 'asc' },
        select: { title: true, scheduledAt: true, batch: { select: { name: true } } },
      }),
      prisma.lecture.count({ where: { teacherId, scheduledAt: { gte: now } } }),
      prisma.attendanceRecord.aggregate({
        where: { lecture: { teacherId } },
        _avg: { finalScore: true },
      }),
      prisma.attendanceRecord.findMany({
        where: { lecture: { teacherId } },
        take: 200,
        orderBy: { createdAt: 'desc' },
        select: { finalScore: true, createdAt: true },
      }),
      prisma.assignmentSubmission.findMany({
        where: { assignment: { teacherId } },
        select: {
          status: true,
          isLate: true,
          marks: true,
          student: { select: { user: { select: { username: true } } } },
        },
      }),
      prisma.exam.findMany({
        where: { teacherId },
        select: {
          title: true,
          startDate: true,
          attempts: { select: { score: true, totalMarks: true } },
        },
      }),
      prisma.resource.findMany({
        where: { teacherId },
        select: { fileType: true },
      }),
      prisma.assignment.findMany({
        where: { teacherId, dueDate: { gte: now } },
        take: 5,
        orderBy: { dueDate: 'asc' },
        select: { title: true, dueDate: true },
      }),
      this.getRecentNotices(),
      prisma.aIChatSession.count({ where: { userId } }),
    ]);

    // Submission stats & student performance
    let pendingReviews = 0;
    let submittedCount = 0;
    let notSubmittedCount = 0;
    let lateCount = 0;
    let scoreTotal = 0;
    let scoreCount = 0;
    const byStudent: Record<string, { total: number; count: number }> = {};

    for (const s of submissions) {
      if (s.status === 'SUBMITTED') pendingReviews++;
      if (s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'LATE_SUBMITTED') {
        submittedCount++;
      } else if (s.status === 'NOT_SUBMITTED') {
        notSubmittedCount++;
      }
      if (s.isLate) lateCount++;
      if (s.marks !== null) {
        scoreTotal += s.marks;
        scoreCount++;
        const name = s.student?.user?.username || 'Unknown';
        if (!byStudent[name]) byStudent[name] = { total: 0, count: 0 };
        byStudent[name].total += s.marks;
        byStudent[name].count++;
      }
    }

    const avgStudentScore = scoreCount > 0 ? Math.round((scoreTotal / scoreCount) * 100) / 100 : 0;
    const studentPerformance = Object.entries(byStudent)
      .map(([studentName, d]) => ({
        studentName,
        averageScore: Math.round((d.total / d.count) * 100) / 100,
      }))
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 10);

    // Exam stats & upcoming deadlines
    let upcomingExamsCount = 0;
    let totalAttempts = 0;
    let passCount = 0;
    let failCount = 0;
    let examScoreTotal = 0;
    let examScoredCount = 0;
    const upcomingExamDeadlines: { type: string; title: string; dueDate: string }[] = [];

    for (const exam of exams) {
      if (exam.startDate && exam.startDate >= now) {
        upcomingExamsCount++;
        upcomingExamDeadlines.push({
          type: 'EXAM',
          title: exam.title,
          dueDate: exam.startDate.toISOString(),
        });
      }
      totalAttempts += exam.attempts.length;
      for (const attempt of exam.attempts) {
        if (attempt.score !== null && attempt.totalMarks !== null && attempt.totalMarks > 0) {
          if ((attempt.score / attempt.totalMarks) * 100 >= 40) passCount++;
          else failCount++;
          examScoreTotal += attempt.score;
          examScoredCount++;
        }
      }
    }

    const upcomingDeadlines = [
      ...upcomingAssignments.map((a) => ({
        type: 'ASSIGNMENT',
        title: a.title,
        dueDate: a.dueDate?.toISOString() || '',
      })),
      ...upcomingExamDeadlines.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5),
    ]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 10);

    // Attendance trends
    const attGrouped: Record<string, { present: number; absent: number }> = {};
    for (const r of attendanceRecords) {
      const date = r.createdAt.toISOString().slice(0, 10);
      if (!attGrouped[date]) attGrouped[date] = { present: 0, absent: 0 };
      if (r.finalScore >= 50) attGrouped[date].present++;
      else attGrouped[date].absent++;
    }
    const attendanceTrends = Object.entries(attGrouped)
      .slice(-14)
      .map(([date, d]) => ({ date, present: d.present, absent: d.absent }));

    // Resource analytics
    const byType: Record<string, number> = {};
    for (const r of resources) {
      byType[r.fileType] = (byType[r.fileType] || 0) + 1;
    }

    return {
      kpis: {
        assignedSubjects,
        assignedBatches,
        todayClasses: todayLectures.length,
        upcomingClasses,
        averageAttendance: Math.round((attendanceAvg._avg.finalScore || 0) * 100) / 100,
        pendingAssignmentReviews: pendingReviews,
        upcomingExams: upcomingExamsCount,
        averageStudentScore: avgStudentScore,
        totalResourcesUploaded: resources.length,
        aiUsageCount: aiUsage,
      },
      widgets: {
        todaySchedule: todayLectures.map((l) => ({
          title: l.title,
          time: l.scheduledAt?.toISOString().slice(11, 16) || '',
          batch: l.batch?.name || '',
        })),
        attendanceTrends,
        assignmentStats: {
          total: submissions.length,
          submitted: submittedCount,
          pending: notSubmittedCount,
          late: lateCount,
        },
        examStats: {
          total: totalAttempts,
          averageScore: examScoredCount > 0 ? Math.round((examScoreTotal / examScoredCount) * 100) / 100 : 0,
          passCount,
          failCount,
        },
        studentPerformance,
        recentNotices,
        upcomingDeadlines,
        resourceAnalytics: {
          total: resources.length,
          byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
        },
      },
    };
  }

  async getStudentDashboardData(userId: string) {
    const student = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, batches: { take: 1, select: { batchId: true } } },
    });
    const studentId = student?.id;
    const batchId = student?.batches?.[0]?.batchId;

    if (!studentId) {
      const [recordingsCount, notificationsCount, aiUsage] = await Promise.all([
        prisma.recording.count({ where: { status: 'AVAILABLE' } }),
        prisma.notification.count({ where: { userId, status: 'UNREAD' } }),
        prisma.aIChatSession.count({ where: { userId } }),
      ]);
      return {
        kpis: {
          attendancePercentage: 0,
          assignmentsPending: 0,
          assignmentsCompleted: 0,
          upcomingExams: 0,
          averageScore: 0,
          recordedLecturesAvailable: recordingsCount,
          downloadedResources: 0,
          recentNotifications: notificationsCount,
          aiQuestionsAsked: aiUsage,
        },
        widgets: null,
      };
    }

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const [
      attendanceRecords,
      submissions,
      assignmentTotal,
      upcomingExamsCount,
      recordingsCount,
      downloadsCount,
      notificationsCount,
      aiUsage,
      todayLectures,
      upcomingLectures,
      batchAssignments,
      batchExams,
      recentNotices,
      subjects,
    ] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
        select: { finalScore: true, createdAt: true },
      }),
      prisma.assignmentSubmission.findMany({
        where: { studentId },
        select: {
          assignmentId: true,
          status: true,
          marks: true,
          assignment: { select: { subjectId: true } },
        },
      }),
      prisma.assignment.count({
        where: { batch: { students: { some: { studentId } } } },
      }),
      prisma.exam.count({ where: { startDate: { gte: now } } }),
      prisma.recording.count({ where: { status: 'AVAILABLE' } }),
      prisma.download.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, status: 'UNREAD' } }),
      prisma.aIChatSession.count({ where: { userId } }),
      batchId
        ? prisma.lecture.findMany({
            where: { batchId, scheduledAt: { gte: startOfDay, lte: endOfDay } },
            orderBy: { scheduledAt: 'asc' },
            select: { title: true, scheduledAt: true, subject: { select: { name: true } } },
          })
        : [],
      batchId
        ? prisma.lecture.findMany({
            where: { batchId, scheduledAt: { gt: now } },
            take: 5,
            orderBy: { scheduledAt: 'asc' },
            select: { title: true, scheduledAt: true, subject: { select: { name: true } } },
          })
        : [],
      batchId
        ? prisma.assignment.findMany({
            where: { batchId },
            take: 10,
            orderBy: { dueDate: 'asc' },
            select: { id: true, title: true, dueDate: true },
          })
        : [],
      batchId
        ? prisma.exam.findMany({
            where: { batchId },
            take: 10,
            orderBy: { startDate: 'asc' },
            select: { title: true, startDate: true, subject: { select: { name: true } } },
          })
        : [],
      this.getRecentNotices(),
      batchId
        ? prisma.subject.findMany({
            where: { batches: { some: { batchId } } },
            select: { id: true, name: true },
          })
        : [],
    ]);

    const subjectIds = subjects.map((s) => s.id);
    const chapterCounts = subjectIds.length > 0
      ? await prisma.chapter.groupBy({
          by: ['subjectId'],
          _count: { id: true },
          where: { subjectId: { in: subjectIds } },
        })
      : [];
    const subjectChapterCount = new Map(chapterCounts.map((c) => [c.subjectId, c._count.id]));

    // Attendance KPI + trend
    const presentCount = attendanceRecords.filter((a) => a.finalScore >= 50).length;
    const attendancePercent = attendanceRecords.length > 0
      ? Math.round((presentCount / attendanceRecords.length) * 10000) / 100
      : 0;
    const attendanceTrends = attendanceRecords.slice(0, 30).map((r) => ({
      date: r.createdAt.toISOString().slice(0, 10),
      status: r.finalScore >= 50 ? 'PRESENT' : 'ABSENT',
    }));

    // Submissions KPI + deadlines + learning progress
    const completedSubmissions = submissions.filter(
      (s) => s.status === 'SUBMITTED' || s.status === 'GRADED',
    );
    const submittedIds = new Set(
      submissions
        .filter(
          (s) =>
            s.status === 'SUBMITTED' ||
            s.status === 'GRADED' ||
            s.status === 'LATE_SUBMITTED' ||
            s.status === 'UNDER_REVIEW',
        )
        .map((s) => s.assignmentId),
    );
    const gradedMarks = submissions.filter((s) => s.marks !== null).map((s) => s.marks as number);
    const avgScoreVal = gradedMarks.length > 0
      ? gradedMarks.reduce((a, b) => a + b, 0) / gradedMarks.length
      : 0;

    const completedBySubject: Record<string, number> = {};
    for (const s of submissions) {
      if (s.assignment.subjectId) {
        completedBySubject[s.assignment.subjectId] = (completedBySubject[s.assignment.subjectId] || 0) + 1;
      }
    }

    return {
      kpis: {
        attendancePercentage: attendancePercent,
        assignmentsPending: Math.max(0, assignmentTotal - completedSubmissions.length),
        assignmentsCompleted: completedSubmissions.length,
        upcomingExams: upcomingExamsCount,
        averageScore: Math.round(avgScoreVal * 100) / 100,
        recordedLecturesAvailable: recordingsCount,
        downloadedResources: downloadsCount,
        recentNotifications: notificationsCount,
        aiQuestionsAsked: aiUsage,
      },
      widgets: {
        todayClasses: todayLectures.map((l) => ({
          title: l.title,
          time: l.scheduledAt?.toISOString().slice(11, 16) || '',
          subject: l.subject?.name || '',
        })),
        upcomingClasses: upcomingLectures.map((l) => ({
          title: l.title,
          time: l.scheduledAt?.toISOString().slice(11, 16) || '',
          subject: l.subject?.name || '',
        })),
        attendanceTrends,
        assignmentDeadlines: batchAssignments.map((a) => ({
          title: a.title,
          dueDate: a.dueDate?.toISOString() || '',
          status: submittedIds.has(a.id) ? 'COMPLETED' : 'PENDING',
        })),
        examCalendar: batchExams.map((e) => ({
          title: e.title,
          date: e.startDate?.toISOString() || '',
          subject: e.subject?.name || '',
        })),
        recentNotices,
        learningProgress: subjects.map((s) => ({
          subject: s.name,
          completed: completedBySubject[s.id] || 0,
          total: subjectChapterCount.get(s.id) || 1,
        })),
        studyAnalytics: { totalStudyHours: 0, completedResources: 0, quizScores: [] },
      },
    };
  }

  async getAdminKPIs() {
    const data = await this.getAdminDashboardData();
    return data.kpis;
  }

  async getTeacherKPIs(userId: string) {
    const data = await this.getTeacherDashboardData(userId);
    return data.kpis;
  }

  async getStudentKPIs(userId: string) {
    const data = await this.getStudentDashboardData(userId);
    return data.kpis;
  }

  async getAdminWidgets() {
    const data = await this.getAdminDashboardData();
    return data.widgets;
  }

  async getTeacherWidgets(userId: string) {
    const data = await this.getTeacherDashboardData(userId);
    return data.widgets;
  }

  async getStudentWidgets(userId: string) {
    const data = await this.getStudentDashboardData(userId);
    return data.widgets;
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

  private async getRecentNotices() {
    const notices = await prisma.notice.findMany({
      where: { status: 'PUBLISHED' },
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { title: true, createdAt: true },
    });
    return notices.map((n) => ({ title: n.title, date: n.createdAt.toISOString() }));
  }
}
