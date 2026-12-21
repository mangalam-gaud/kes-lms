import {
  PrismaClient,
  AttendanceStatus,
  LectureStatus,
  AssignmentStatus,
  SubmissionStatus,
  ExamStatus,
  ExamAttemptStatus,
  NoticeCategory,
  NoticeStatus,
  NotificationPriority,
  AcademicStatus,
  BatchStatus,
  TargetAudience,
} from '@prisma/client';
import { hash, Algorithm } from '@node-rs/argon2';
import dotenv from 'dotenv';

dotenv.config({ override: process.env.NODE_ENV !== 'production' });

const prisma = new PrismaClient({
  datasources: process.env.DATABASE_URL ? { db: { url: process.env.DATABASE_URL } } : undefined,
});

async function ensureUserWithRole(params: {
  username: string;
  email: string;
  password: string;
  roleId: string;
}) {
  const passwordHash = await hash(params.password, { algorithm: Algorithm.Argon2id });
  return prisma.user.upsert({
    where: { username: params.username },
    update: {
      passwordHash,
      emailVerified: true,
      mustChangePassword: false,
      status: 'ACTIVE',
    },
    create: {
      username: params.username,
      email: params.email,
      passwordHash,
      roleId: params.roleId,
      emailVerified: true,
      mustChangePassword: false,
      status: 'ACTIVE',
    },
  });
}

async function main() {
  console.log('Seeding KES LMS demo accounts and academic data on Neon PostgreSQL...');

  // 1. Roles
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'System administrator with full access' },
  });
  const teacherRole = await prisma.role.upsert({
    where: { name: 'TEACHER' },
    update: {},
    create: { name: 'TEACHER', description: 'Faculty member' },
  });
  const studentRole = await prisma.role.upsert({
    where: { name: 'STUDENT' },
    update: {},
    create: { name: 'STUDENT', description: 'Enrolled student' },
  });

  // 2. Admin user
  const adminUser = await ensureUserWithRole({
    username: 'admin',
    email: 'admin@kesshroffcollege.edu',
    password: 'admin123',
    roleId: adminRole.id,
  });

  // 3. Institute
  const institute = await prisma.institute.upsert({
    where: { code: 'KESSHROFF' },
    update: {},
    create: {
      name: 'K.E.S. Shroff College',
      shortName: 'KES',
      code: 'KESSHROFF',
      email: 'info@kesshroffcollege.edu',
      address: 'Bhulabhai Desai Road, Kandivali West',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
    },
  });

  // 4. Departments (4 departments)
  const csDept = await prisma.department.upsert({
    where: { code: 'CS' },
    update: {},
    create: {
      name: 'Computer Science',
      code: 'CS',
      description: 'Department of Computer Science',
      instituteId: institute.id,
    },
  });
  const itDept = await prisma.department.upsert({
    where: { code: 'IT' },
    update: {},
    create: {
      name: 'Information Technology',
      code: 'IT',
      description: 'Department of Information Technology',
      instituteId: institute.id,
    },
  });
  const dsDept = await prisma.department.upsert({
    where: { code: 'DS' },
    update: {},
    create: {
      name: 'Data Science & Analytics',
      code: 'DS',
      description: 'Department of Data Science and Quantitative Analytics',
      instituteId: institute.id,
    },
  });
  const comDept = await prisma.department.upsert({
    where: { code: 'COM' },
    update: {},
    create: {
      name: 'Commerce & Accountancy',
      code: 'COM',
      description: 'Department of Commerce, Finance, and Accountancy',
      instituteId: institute.id,
    },
  });

  // 5. Academic Year
  let academicYear = await prisma.academicYear.findFirst({
    where: { name: '2025-2026', departmentId: csDept.id },
  });
  if (!academicYear) {
    academicYear = await prisma.academicYear.create({
      data: {
        departmentId: csDept.id,
        name: '2025-2026',
        startDate: new Date('2025-06-01'),
        endDate: new Date('2026-05-31'),
        status: AcademicStatus.ACTIVE,
      },
    });
  }

  // 6. Semester
  let semester = await prisma.semester.findFirst({
    where: { academicYearId: academicYear.id, number: 1 },
  });
  if (!semester) {
    semester = await prisma.semester.create({
      data: {
        academicYearId: academicYear.id,
        name: 'Semester 1',
        number: 1,
        startDate: new Date('2025-06-01'),
        endDate: new Date('2026-05-31'),
        status: AcademicStatus.ACTIVE,
      },
    });
  }

  // 7. Courses (4 programs)
  const bcaCourse = await prisma.course.upsert({
    where: { code: 'BCA' },
    update: {},
    create: {
      departmentId: csDept.id,
      semesterId: semester.id,
      name: 'Bachelor of Computer Applications',
      code: 'BCA',
      duration: 3,
    },
  });
  const bscitCourse = await prisma.course.upsert({
    where: { code: 'BSCIT' },
    update: {},
    create: {
      departmentId: itDept.id,
      semesterId: semester.id,
      name: 'B.Sc. Information Technology',
      code: 'BSCIT',
      duration: 3,
    },
  });
  const bscdsCourse = await prisma.course.upsert({
    where: { code: 'BSCDS' },
    update: {},
    create: {
      departmentId: dsDept.id,
      semesterId: semester.id,
      name: 'B.Sc. Data Science',
      code: 'BSCDS',
      duration: 3,
    },
  });
  await prisma.course.upsert({
    where: { code: 'BCOMH' },
    update: {},
    create: {
      departmentId: comDept.id,
      semesterId: semester.id,
      name: 'B.Com. Honours (Finance)',
      code: 'BCOMH',
      duration: 3,
    },
  });

  // 8. Subjects
  const bcaSubjectSeeds = [
    { code: 'CS101', name: 'Introduction to Programming', credits: 4 },
    { code: 'CS102', name: 'Database Management Systems', credits: 4 },
    { code: 'CS103', name: 'Operating Systems', credits: 3 },
  ];
  const bcaSubjects = [];
  for (const s of bcaSubjectSeeds) {
    const subj = await prisma.subject.upsert({
      where: { courseId_code: { courseId: bcaCourse.id, code: s.code } },
      update: {},
      create: {
        courseId: bcaCourse.id,
        semesterId: semester.id,
        name: s.name,
        code: s.code,
        credits: s.credits,
      },
    });
    bcaSubjects.push(subj);
  }
  const [cs101, cs102, cs103] = bcaSubjects;

  const itSubjectSeeds = [
    { code: 'IT201', name: 'Web Systems Architecture', credits: 4 },
    { code: 'IT202', name: 'Computer Networks', credits: 4 },
  ];
  const itSubjects = [];
  for (const s of itSubjectSeeds) {
    const subj = await prisma.subject.upsert({
      where: { courseId_code: { courseId: bscitCourse.id, code: s.code } },
      update: {},
      create: {
        courseId: bscitCourse.id,
        semesterId: semester.id,
        name: s.name,
        code: s.code,
        credits: s.credits,
      },
    });
    itSubjects.push(subj);
  }
  const [it201, it202] = itSubjects;

  const dsSubjectSeeds = [
    { code: 'DS301', name: 'Applied Statistics & Probability', credits: 4 },
    { code: 'DS302', name: 'Python for Data Analysis', credits: 4 },
  ];
  const dsSubjects = [];
  for (const s of dsSubjectSeeds) {
    const subj = await prisma.subject.upsert({
      where: { courseId_code: { courseId: bscdsCourse.id, code: s.code } },
      update: {},
      create: {
        courseId: bscdsCourse.id,
        semesterId: semester.id,
        name: s.name,
        code: s.code,
        credits: s.credits,
      },
    });
    dsSubjects.push(subj);
  }
  const [ds301, ds302] = dsSubjects;

  // 9. Teachers (3 faculty accounts)
  const teacherUser1 = await ensureUserWithRole({
    username: 'TCHCS001',
    email: 'teacher@kesshroffcollege.edu',
    password: 'teacher',
    roleId: teacherRole.id,
  });
  const teacherProfile1 = await prisma.teacherProfile.upsert({
    where: { teacherId: 'TCHCS001' },
    update: {},
    create: {
      userId: teacherUser1.id,
      teacherId: 'TCHCS001',
      firstName: 'Nikhil',
      lastName: 'Joshi',
      designation: 'Assistant Professor',
      departmentId: csDept.id,
    },
  });

  const teacherUser2 = await ensureUserWithRole({
    username: 'TCHIT002',
    email: 'kavita.menon@kesshroffcollege.edu',
    password: 'teacher',
    roleId: teacherRole.id,
  });
  const teacherProfile2 = await prisma.teacherProfile.upsert({
    where: { teacherId: 'TCHIT002' },
    update: {},
    create: {
      userId: teacherUser2.id,
      teacherId: 'TCHIT002',
      firstName: 'Kavita',
      lastName: 'Menon',
      designation: 'Head of Department',
      departmentId: itDept.id,
    },
  });

  const teacherUser3 = await ensureUserWithRole({
    username: 'TCHDS003',
    email: 'priya.rao@kesshroffcollege.edu',
    password: 'teacher',
    roleId: teacherRole.id,
  });
  const teacherProfile3 = await prisma.teacherProfile.upsert({
    where: { teacherId: 'TCHDS003' },
    update: {},
    create: {
      userId: teacherUser3.id,
      teacherId: 'TCHDS003',
      firstName: 'Priya',
      lastName: 'Rao',
      designation: 'Associate Professor',
      departmentId: dsDept.id,
    },
  });

  // 10. Students (8 students across BCA, BSc IT, and BSc DS)
  const studentDefs = [
    { username: 'CS20240001', email: 'student@kesshroffcollege.edu', firstName: 'Jane', lastName: 'Smith', roll: '01', dept: csDept.id, course: bcaCourse.id, batchKey: 'BCA' },
    { username: 'CS20240002', email: 'aarav.kulkarni@kesshroffcollege.edu', firstName: 'Aarav', lastName: 'Kulkarni', roll: '02', dept: csDept.id, course: bcaCourse.id, batchKey: 'BCA' },
    { username: 'CS20240003', email: 'meera.nair@kesshroffcollege.edu', firstName: 'Meera', lastName: 'Nair', roll: '03', dept: csDept.id, course: bcaCourse.id, batchKey: 'BCA' },
    { username: 'CS20240004', email: 'rohan.desai@kesshroffcollege.edu', firstName: 'Rohan', lastName: 'Desai', roll: '04', dept: csDept.id, course: bcaCourse.id, batchKey: 'BCA' },
    { username: 'IT20240001', email: 'ananya.sharma@kesshroffcollege.edu', firstName: 'Ananya', lastName: 'Sharma', roll: '01', dept: itDept.id, course: bscitCourse.id, batchKey: 'IT' },
    { username: 'IT20240002', email: 'dev.patel@kesshroffcollege.edu', firstName: 'Dev', lastName: 'Patel', roll: '02', dept: itDept.id, course: bscitCourse.id, batchKey: 'IT' },
    { username: 'DS20240001', email: 'isha.verma@kesshroffcollege.edu', firstName: 'Isha', lastName: 'Verma', roll: '01', dept: dsDept.id, course: bscdsCourse.id, batchKey: 'DS' },
    { username: 'DS20240002', email: 'kabir.mehta@kesshroffcollege.edu', firstName: 'Kabir', lastName: 'Mehta', roll: '02', dept: dsDept.id, course: bscdsCourse.id, batchKey: 'DS' },
  ];

  const bcaStudents: Array<{ profile: { id: string; userId: string }; roll: string }> = [];
  const itStudents: Array<{ profile: { id: string; userId: string }; roll: string }> = [];
  const dsStudents: Array<{ profile: { id: string; userId: string }; roll: string }> = [];

  for (const st of studentDefs) {
    const u = await ensureUserWithRole({
      username: st.username,
      email: st.email,
      password: 'student',
      roleId: studentRole.id,
    });
    const sp = await prisma.studentProfile.upsert({
      where: { studentId: st.username },
      update: {},
      create: {
        userId: u.id,
        studentId: st.username,
        firstName: st.firstName,
        lastName: st.lastName,
        departmentId: st.dept,
        courseId: st.course,
        currentSemesterId: semester.id,
        enrollmentYear: 2024,
      },
    });
    if (st.batchKey === 'BCA') bcaStudents.push({ profile: sp, roll: st.roll });
    if (st.batchKey === 'IT') itStudents.push({ profile: sp, roll: st.roll });
    if (st.batchKey === 'DS') dsStudents.push({ profile: sp, roll: st.roll });
  }

  // 11. Batches & enrollments
  const bcaBatch = await prisma.batch.upsert({
    where: { code: 'BCA-S1-A' },
    update: {},
    create: {
      courseId: bcaCourse.id,
      semesterId: semester.id,
      name: 'BCA Semester 1 - Batch A',
      code: 'BCA-S1-A',
      startDate: new Date('2025-06-01'),
      endDate: new Date('2026-05-31'),
      status: BatchStatus.ACTIVE,
    },
  });
  const itBatch = await prisma.batch.upsert({
    where: { code: 'BSCIT-S1-A' },
    update: {},
    create: {
      courseId: bscitCourse.id,
      semesterId: semester.id,
      name: 'B.Sc. IT Semester 1 - Batch A',
      code: 'BSCIT-S1-A',
      startDate: new Date('2025-06-01'),
      endDate: new Date('2026-05-31'),
      status: BatchStatus.ACTIVE,
    },
  });
  const dsBatch = await prisma.batch.upsert({
    where: { code: 'BSCDS-S1-A' },
    update: {},
    create: {
      courseId: bscdsCourse.id,
      semesterId: semester.id,
      name: 'B.Sc. Data Science - Batch A',
      code: 'BSCDS-S1-A',
      startDate: new Date('2025-06-01'),
      endDate: new Date('2026-05-31'),
      status: BatchStatus.ACTIVE,
    },
  });

  for (const sp of bcaStudents) {
    await prisma.batchStudent.upsert({
      where: { batchId_studentId: { batchId: bcaBatch.id, studentId: sp.profile.id } },
      update: {},
      create: { batchId: bcaBatch.id, studentId: sp.profile.id, rollNumber: sp.roll },
    });
  }
  for (const sp of itStudents) {
    await prisma.batchStudent.upsert({
      where: { batchId_studentId: { batchId: itBatch.id, studentId: sp.profile.id } },
      update: {},
      create: { batchId: itBatch.id, studentId: sp.profile.id, rollNumber: sp.roll },
    });
  }
  for (const sp of dsStudents) {
    await prisma.batchStudent.upsert({
      where: { batchId_studentId: { batchId: dsBatch.id, studentId: sp.profile.id } },
      update: {},
      create: { batchId: dsBatch.id, studentId: sp.profile.id, rollNumber: sp.roll },
    });
  }

  for (const [bId, tId] of [
    [bcaBatch.id, teacherProfile1.id],
    [bcaBatch.id, teacherProfile2.id],
    [itBatch.id, teacherProfile2.id],
    [dsBatch.id, teacherProfile3.id],
  ] as const) {
    await prisma.batchTeacher.upsert({
      where: { batchId_teacherId: { batchId: bId, teacherId: tId } },
      update: {},
      create: { batchId: bId, teacherId: tId },
    });
  }

  for (const subj of bcaSubjects) {
    await prisma.batchSubject.upsert({
      where: { batchId_subjectId: { batchId: bcaBatch.id, subjectId: subj.id } },
      update: {},
      create: { batchId: bcaBatch.id, subjectId: subj.id },
    });
    await prisma.teacherSubject.upsert({
      where: { teacherId_subjectId: { teacherId: teacherProfile1.id, subjectId: subj.id } },
      update: {},
      create: { teacherId: teacherProfile1.id, subjectId: subj.id },
    });
  }
  for (const subj of itSubjects) {
    await prisma.batchSubject.upsert({
      where: { batchId_subjectId: { batchId: itBatch.id, subjectId: subj.id } },
      update: {},
      create: { batchId: itBatch.id, subjectId: subj.id },
    });
    await prisma.teacherSubject.upsert({
      where: { teacherId_subjectId: { teacherId: teacherProfile2.id, subjectId: subj.id } },
      update: {},
      create: { teacherId: teacherProfile2.id, subjectId: subj.id },
    });
  }
  for (const subj of dsSubjects) {
    await prisma.batchSubject.upsert({
      where: { batchId_subjectId: { batchId: dsBatch.id, subjectId: subj.id } },
      update: {},
      create: { batchId: dsBatch.id, subjectId: subj.id },
    });
    await prisma.teacherSubject.upsert({
      where: { teacherId_subjectId: { teacherId: teacherProfile3.id, subjectId: subj.id } },
      update: {},
      create: { teacherId: teacherProfile3.id, subjectId: subj.id },
    });
  }

  // Date helpers
  const now = new Date();
  const daysAgo = (d: number, hour = 10) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    dt.setHours(hour, 0, 0, 0);
    return dt;
  };
  const daysAhead = (d: number, hour = 11) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() + d);
    dt.setHours(hour, 0, 0, 0);
    return dt;
  };

  // 12. Base BCA Lectures / Attendance / Assignments / Exams (only if < 6)
  const existingLectures = await prisma.lecture.count();
  if (existingLectures < 10) {
    const extraLectures = [
      { subj: cs101, teacher: teacherProfile1.id, batch: bcaBatch.id, title: 'Data Structures & Arrays Seminar', at: daysAgo(9, 10), status: LectureStatus.COMPLETED },
      { subj: cs102, teacher: teacherProfile1.id, batch: bcaBatch.id, title: 'Transactions & ACID Guarantees', at: daysAhead(1, 14), status: LectureStatus.SCHEDULED },
      { subj: cs103, teacher: teacherProfile1.id, batch: bcaBatch.id, title: 'Deadlocks & Resource Allocation', at: daysAhead(3, 10), status: LectureStatus.SCHEDULED },
      { subj: it201, teacher: teacherProfile2.id, batch: itBatch.id, title: 'HTTP/2, REST & API Design Patterns', at: daysAgo(2, 11), status: LectureStatus.COMPLETED },
      { subj: it202, teacher: teacherProfile2.id, batch: itBatch.id, title: 'TCP/IP Congestion Control Lab', at: daysAhead(0, 14), status: LectureStatus.LIVE },
      { subj: ds301, teacher: teacherProfile3.id, batch: dsBatch.id, title: 'Bayesian Inference Fundamentals', at: daysAgo(4, 9), status: LectureStatus.COMPLETED },
      { subj: ds302, teacher: teacherProfile3.id, batch: dsBatch.id, title: 'Vectorized Analysis with NumPy', at: daysAhead(2, 15), status: LectureStatus.SCHEDULED },
    ];

    for (const lp of extraLectures) {
      const existing = await prisma.lecture.findFirst({ where: { title: lp.title, batchId: lp.batch } });
      if (!existing) {
        const lec = await prisma.lecture.create({
          data: {
            subjectId: lp.subj.id,
            teacherId: lp.teacher,
            batchId: lp.batch,
            title: lp.title,
            scheduledAt: lp.at,
            startTime: `${String(lp.at.getHours()).padStart(2, '0')}:00`,
            endTime: `${String(lp.at.getHours() + 1).padStart(2, '0')}:00`,
            duration: 60,
            status: lp.status,
          },
        });

        if (lp.status === LectureStatus.COMPLETED) {
          const targets = lp.batch === bcaBatch.id ? bcaStudents : lp.batch === itBatch.id ? itStudents : dsStudents;
          for (let si = 0; si < targets.length; si++) {
            const absent = lp.batch === bcaBatch.id && si === 3;
            await prisma.attendanceRecord.upsert({
              where: { lectureId_studentId: { lectureId: lec.id, studentId: targets[si].profile.id } },
              update: {},
              create: {
                lectureId: lec.id,
                studentId: targets[si].profile.id,
                status: absent ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT,
                presenceScore: absent ? 20 : 94,
                finalScore: absent ? 20 : 94,
              },
            });
          }
        }
      }
    }
  }

  // Ensure initial BCA lecture data exists if DB was totally fresh
  const lectureCheck = await prisma.lecture.findFirst({ where: { title: 'Variables, Types & Control Flow' } });
  if (!lectureCheck) {
    const basePlans = [
      { subj: cs101, title: 'Variables, Types & Control Flow', at: daysAgo(6, 9), status: LectureStatus.COMPLETED },
      { subj: cs102, title: 'Relational Modeling & ER Diagrams', at: daysAgo(5, 11), status: LectureStatus.COMPLETED },
      { subj: cs103, title: 'Processes & Thread Scheduling', at: daysAgo(3, 10), status: LectureStatus.COMPLETED },
      { subj: cs101, title: 'Functions & Recursion Workshop', at: daysAgo(1, 14), status: LectureStatus.COMPLETED },
      { subj: cs102, title: 'SQL Joins & Indexing Lab', at: daysAhead(0, 10), status: LectureStatus.LIVE },
      { subj: cs103, title: 'Memory Paging Walkthrough', at: daysAhead(2, 11), status: LectureStatus.SCHEDULED },
    ];
    for (const lp of basePlans) {
      const lec = await prisma.lecture.create({
        data: {
          subjectId: lp.subj.id,
          teacherId: teacherProfile1.id,
          batchId: bcaBatch.id,
          title: lp.title,
          scheduledAt: lp.at,
          startTime: `${String(lp.at.getHours()).padStart(2, '0')}:00`,
          endTime: `${String(lp.at.getHours() + 1).padStart(2, '0')}:00`,
          duration: 60,
          status: lp.status,
        },
      });
      if (lp.status === LectureStatus.COMPLETED) {
        for (let si = 0; si < bcaStudents.length; si++) {
          const absent = si === 3;
          await prisma.attendanceRecord.upsert({
            where: { lectureId_studentId: { lectureId: lec.id, studentId: bcaStudents[si].profile.id } },
            update: {},
            create: {
              lectureId: lec.id,
              studentId: bcaStudents[si].profile.id,
              status: absent ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT,
              presenceScore: absent ? 15 : 92,
              finalScore: absent ? 15 : 92,
            },
          });
        }
      }
    }
  }

  // 13. Extra assignments across programs
  const assignmentSeeds = [
    { subj: cs103.id, teacher: teacherProfile1.id, batch: bcaBatch.id, title: 'CPU Scheduling Simulator Report', desc: 'Compare Round Robin, FCFS, and SJF scheduling with Gantt charts.', marks: 25, due: daysAhead(6, 23), targets: bcaStudents },
    { subj: it201.id, teacher: teacherProfile2.id, batch: itBatch.id, title: 'RESTful Service Blueprint', desc: 'Design clean resource endpoints and OpenAPI specs for a library catalog.', marks: 30, due: daysAhead(5, 23), targets: itStudents },
    { subj: ds301.id, teacher: teacherProfile3.id, batch: dsBatch.id, title: 'Hypothesis Testing Case Study', desc: 'Perform a two-sample t-test and interpret p-values on campus survey data.', marks: 20, due: daysAgo(2, 23), targets: dsStudents },
  ];
  for (const a of assignmentSeeds) {
    const existing = await prisma.assignment.findFirst({ where: { title: a.title, batchId: a.batch } });
    if (!existing) {
      const created = await prisma.assignment.create({
        data: {
          subjectId: a.subj,
          teacherId: a.teacher,
          batchId: a.batch,
          title: a.title,
          description: a.desc,
          totalMarks: a.marks,
          dueDate: a.due,
          status: AssignmentStatus.PUBLISHED,
        },
      });
      for (let si = 0; si < a.targets.length; si++) {
        const submitted = si === 0 || si === 2;
        await prisma.assignmentSubmission.upsert({
          where: { assignmentId_studentId: { assignmentId: created.id, studentId: a.targets[si].profile.id } },
          update: {},
          create: {
            assignmentId: created.id,
            studentId: a.targets[si].profile.id,
            status: submitted ? SubmissionStatus.GRADED : SubmissionStatus.NOT_SUBMITTED,
            marks: submitted ? Math.round(a.marks * (0.8 + si * 0.04)) : null,
            submittedAt: submitted ? daysAgo(1, 14) : null,
          },
        });
      }
    }
  }

  // 14. Extra exams & evaluated attempts
  const itExamTitle = 'Network Fundamentals Quiz';
  if (!(await prisma.exam.findFirst({ where: { title: itExamTitle } }))) {
    const itExam = await prisma.exam.create({
      data: {
        subjectId: it202.id,
        teacherId: teacherProfile2.id,
        batchId: itBatch.id,
        title: itExamTitle,
        durationMinutes: 40,
        passPercentage: 40,
        totalMarks: 40,
        startDate: daysAgo(3, 10),
        endDate: daysAgo(3, 12),
        status: ExamStatus.COMPLETED,
      },
    });
    for (let si = 0; si < itStudents.length; si++) {
      const score = si === 0 ? 35 : 31;
      await prisma.examAttempt.upsert({
        where: { examId_studentId: { examId: itExam.id, studentId: itStudents[si].profile.id } },
        update: {},
        create: {
          examId: itExam.id,
          studentId: itStudents[si].profile.id,
          status: ExamAttemptStatus.EVALUATED,
          score,
          totalMarks: 40,
          percentage: Math.round((score / 40) * 100),
          passStatus: 'PASS',
          startedAt: daysAgo(3, 10),
          submittedAt: daysAgo(3, 11),
        },
      });
    }
  }

  const dsExamTitle = 'Applied Statistics Assessment';
  if (!(await prisma.exam.findFirst({ where: { title: dsExamTitle } }))) {
    const dsExam = await prisma.exam.create({
      data: {
        subjectId: ds301.id,
        teacherId: teacherProfile3.id,
        batchId: dsBatch.id,
        title: dsExamTitle,
        durationMinutes: 50,
        passPercentage: 40,
        totalMarks: 50,
        startDate: daysAhead(7, 10),
        endDate: daysAhead(7, 12),
        status: ExamStatus.SCHEDULED,
      },
    });
    void dsExam;
  }

  // 15. Rich campus notices
  const noticeSeeds = [
    {
      title: 'Annual Research Colloquium — Call for Abstracts',
      description: 'Undergraduate students across CS, IT, and Data Science may submit one-page abstracts by next Friday.',
      category: NoticeCategory.ACADEMIC,
      priority: NotificationPriority.HIGH,
      audience: TargetAudience.ALL_USERS,
    },
    {
      title: 'Digital Library Extended Hours During Mid-Terms',
      description: 'The main reading hall and digital resource desk remain open from 7:30 AM to 9:00 PM on weekdays.',
      category: NoticeCategory.EVENT,
      priority: NotificationPriority.MEDIUM,
      audience: TargetAudience.ALL_STUDENTS,
    },
    {
      title: 'Faculty Grading Window Reminder',
      description: 'Please finalize internal assessment scores for Semester 1 assignments before month-end review.',
      category: NoticeCategory.EXAMINATION,
      priority: NotificationPriority.HIGH,
      audience: TargetAudience.ALL_TEACHERS,
    },
  ];
  for (const n of noticeSeeds) {
    const exists = await prisma.notice.findFirst({ where: { title: n.title } });
    if (!exists) {
      await prisma.notice.create({
        data: {
          title: n.title,
          description: n.description,
          category: n.category,
          priority: n.priority,
          status: NoticeStatus.PUBLISHED,
          targetAudience: n.audience,
          postedById: adminUser.id,
          publishAt: daysAgo(1, 10),
        },
      });
    }
  }

  // 16. Ensure demo user notifications
  const demoUsers = [adminUser, teacherUser1, ...bcaStudents.map((s) => ({ id: s.profile.userId }))];
  for (const du of demoUsers) {
    const notifExists = await prisma.notification.findFirst({
      where: { userId: du.id, title: 'Welcome to Semester 1 (2025–2026)' },
    });
    if (!notifExists) {
      await prisma.notification.create({
        data: {
          userId: du.id,
          title: 'Welcome to Semester 1 (2025–2026)',
          message: 'Your academic schedule, coursework, and notices are now live in KES LMS.',
          priority: NotificationPriority.MEDIUM,
        },
      });
    }
  }

  console.log('Rich seed completed successfully!');
  console.log('Demo accounts:');
  console.log('  Admin:   admin      / admin123');
  console.log('  Faculty: TCHCS001   / teacher  (Prof. Nikhil Joshi)');
  console.log('  Faculty: TCHIT002   / teacher  (Dr. Kavita Menon)');
  console.log('  Faculty: TCHDS003   / teacher  (Dr. Priya Rao)');
  console.log('  Student: CS20240002 / student  (Aarav Kulkarni)');
  console.log('  Student: CS20240003 / student  (Meera Nair)');
  console.log('  Student: CS20240001 / student  (Jane Smith)');
  console.log('  Student: CS20240004 / student  (Rohan Desai — low attendance alert)');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
