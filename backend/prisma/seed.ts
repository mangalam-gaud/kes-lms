import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create roles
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

  // Create admin user
  const adminHash = await argon2.hash('admin123');
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@kesshroffcollege.edu',
      passwordHash: adminHash,
      roleId: adminRole.id,
      emailVerified: true,
      mustChangePassword: false,
      status: 'ACTIVE',
    },
  });

  // Create institute
  const institute = await prisma.institute.upsert({
    where: { code: 'KESSHROFF' },
    update: {},
    create: {
      name: 'K.E.S. Shroff College',
      code: 'KESSHROFF',
      address: 'Mumbai, Maharashtra, India',
    },
  });

  // Create departments
  const dept = await prisma.department.upsert({
    where: { code: 'CS' },
    update: {},
    create: {
      name: 'Computer Science',
      code: 'CS',
      description: 'Department of Computer Science',
      instituteId: institute.id,
    },
  });

  // Create academic year
  const academicYear = await prisma.academicYear.create({
    data: {
      departmentId: dept.id,
      name: '2024-2025',
      startDate: new Date('2024-06-01'),
      endDate: new Date('2025-05-31'),
    },
  });

  // Create semester
  const semester = await prisma.semester.create({
    data: {
      academicYearId: academicYear.id,
      name: 'Semester 1',
      number: 1,
      startDate: new Date('2024-06-01'),
      endDate: new Date('2024-11-30'),
    },
  });

  // Create course
  const course = await prisma.course.create({
    data: {
      departmentId: dept.id,
      semesterId: semester.id,
      name: 'Bachelor of Computer Applications',
      code: 'BCA',
      duration: 3,
    },
  });

  // Create subject
  const subject = await prisma.subject.create({
    data: {
      courseId: course.id,
      semesterId: semester.id,
      name: 'Introduction to Programming',
      code: 'CS101',
      credits: 4,
    },
  });

  // Create teacher user
  const teacherHash = await argon2.hash('teacher');
  const teacherUser = await prisma.user.upsert({
    where: { username: 'TCHCS001' },
    update: {},
    create: {
      username: 'TCHCS001',
      email: 'teacher@kesshroffcollege.edu',
      passwordHash: teacherHash,
      roleId: teacherRole.id,
      emailVerified: true,
      mustChangePassword: false,
      status: 'ACTIVE',
      teacherProfile: {
        create: {
          teacherId: 'TCHCS001',
          firstName: 'John',
          lastName: 'Doe',
          email: 'teacher@kesshroffcollege.edu',
          departmentId: dept.id,
        },
      },
    },
  });

  // Create student user
  const studentHash = await argon2.hash('student');
  const studentUser = await prisma.user.upsert({
    where: { username: 'CS20240001' },
    update: {},
    create: {
      username: 'CS20240001',
      email: 'student@kesshroffcollege.edu',
      passwordHash: studentHash,
      roleId: studentRole.id,
      emailVerified: true,
      mustChangePassword: false,
      status: 'ACTIVE',
      studentProfile: {
        create: {
          studentId: 'CS20240001',
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'student@kesshroffcollege.edu',
          departmentId: dept.id,
          courseId: course.id,
          currentSemesterId: semester.id,
          enrollmentYear: 2024,
        },
      },
    },
  });

  // Create batch
  const batch = await prisma.batch.create({
    data: {
      courseId: course.id,
      name: 'BCA Semester 1 - Batch A',
      startDate: new Date('2024-06-01'),
      endDate: new Date('2024-11-30'),
      students: {
        create: {
          studentId: studentUser.studentProfile!.id,
        },
      },
      teachers: {
        create: {
          teacherId: teacherUser.teacherProfile!.id,
        },
      },
    },
  });

  // Assign teacher to subject
  await prisma.teacherSubject.create({
    data: {
      teacherId: teacherUser.teacherProfile!.id,
      subjectId: subject.id,
    },
  });

  console.log('Seed completed successfully');
  console.log('---');
  console.log('Admin login:   username=admin / password=admin123');
  console.log('Teacher login: username=TCHCS001 / password=teacher');
  console.log('Student login: username=CS20240001 / password=student');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
