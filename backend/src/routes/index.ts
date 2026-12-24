import { Application } from 'express';
import { env } from '../config/env';
import healthRoutes from './health.routes';
import authRoutes from '../modules/auth/auth.routes';
import profileRoutes from '../modules/profile/profile.routes';
import instituteRoutes from '../modules/institute/institute.routes';
import departmentRoutes from '../modules/departments/departments.routes';
import academicYearRoutes from '../modules/academic-years/academic-years.routes';
import semesterRoutes from '../modules/semesters/semesters.routes';
import courseRoutes from '../modules/courses/courses.routes';
import subjectRoutes from '../modules/subjects/subjects.routes';
import chapterRoutes from '../modules/chapters/chapters.routes';
import topicRoutes from '../modules/topics/topics.routes';
import learningOutcomeRoutes from '../modules/learning-outcomes/learning-outcomes.routes';
import studentRoutes from '../modules/students/students.routes';
import teacherRoutes from '../modules/teacher/routes';
import batchRoutes from '../modules/batch/routes';
import timetableRoutes from '../modules/timetable/routes';
import holidayRoutes from '../modules/holiday/routes';
import lectureRoutes from '../modules/lecture/routes';
import classroomRoutes from '../modules/classroom/routes';
import recordingRoutes from '../modules/recording/routes';
import resourceRoutes from '../modules/resource/routes';
import downloadRoutes from '../modules/download/routes';
import attendanceRoutes from '../modules/attendance/routes';
import assignmentRoutes from '../modules/assignment/routes';
import examRoutes from '../modules/exam/routes';
import communicationRoutes from '../modules/communication/routes';
import aiRoutes from '../modules/ai/routes';
import chatRoutes from '../modules/chat/routes';
import dashboardRoutes from '../modules/dashboard/routes';
import pwaRoutes from '../modules/pwa/routes';
import systemRoutes from '../modules/system/routes';
import certificateRoutes from '../modules/certificates/certificates.routes';

export function registerRoutes(app: Application): void {
  const prefix = env.apiPrefix;

  // Root-level health endpoints (for Nginx / load balancer)
  app.use('/health', healthRoutes);

  // API-level routes
  app.use(`${prefix}/health`, healthRoutes);
  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/profile`, profileRoutes);
  app.use(`${prefix}/institute`, instituteRoutes);
  app.use(`${prefix}/departments`, departmentRoutes);
  app.use(`${prefix}/academic-years`, academicYearRoutes);
  app.use(`${prefix}/semesters`, semesterRoutes);
  app.use(`${prefix}/courses`, courseRoutes);
  app.use(`${prefix}/subjects`, subjectRoutes);
  app.use(`${prefix}/chapters`, chapterRoutes);
  app.use(`${prefix}/topics`, topicRoutes);
  app.use(`${prefix}/learning-outcomes`, learningOutcomeRoutes);
  app.use(`${prefix}/students`, studentRoutes);
  app.use(`${prefix}/teachers`, teacherRoutes);
  app.use(`${prefix}/batches`, batchRoutes);
  app.use(`${prefix}/timetables`, timetableRoutes);
  app.use(`${prefix}/holidays`, holidayRoutes);
  app.use(`${prefix}/lectures`, lectureRoutes);
  app.use(`${prefix}/classroom`, classroomRoutes);
  app.use(`${prefix}/recordings`, recordingRoutes);
  app.use(`${prefix}/resources`, resourceRoutes);
  app.use(`${prefix}/downloads`, downloadRoutes);
  app.use(`${prefix}/attendance`, attendanceRoutes);
  app.use(`${prefix}/assignments`, assignmentRoutes);
  app.use(`${prefix}/exams`, examRoutes);
  app.use(`${prefix}/communication`, communicationRoutes);
  app.use(`${prefix}/ai`, aiRoutes);
  app.use(`${prefix}/ai`, chatRoutes);
  app.use(prefix, dashboardRoutes);
  app.use(`${prefix}/pwa`, pwaRoutes);
  app.use(`${prefix}/system`, systemRoutes);
  app.use(`${prefix}/certificates`, certificateRoutes);
}
