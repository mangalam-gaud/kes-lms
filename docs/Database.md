# KES LMS v1.0 - Database Schema

## Technology
- **ORM:** Prisma ORM
- **Database:** PostgreSQL

## Core Tables

### Users & Authentication
- `users` - Base user accounts with roles (ADMIN, TEACHER, STUDENT)
- `passwords` - Hashed passwords
- `sessions` - Active login sessions (max 1 per user)
- `refresh_tokens` - JWT refresh tokens with rotation
- `remembered_devices` - Trusted devices (max 3 per user)

### Profiles
- `admin_profiles` - Admin details
- `teacher_profiles` - Teacher details (linked to teacherId)
- `student_profiles` - Student details (linked to studentId)

### Academic Structure
- `institutes` - Institute/college info
- `departments` - Academic departments
- `academic_years` - Academic years
- `semesters` - Semesters within academic years
- `courses` - Academic programs/courses
- `subjects` - Subjects within courses
- `chapters` - Chapters within subjects
- `topics` - Topics within chapters
- `learning_outcomes` - Learning outcomes for topics

### Batch & Timetable
- `batches` - Student groups
- `batch_students` - Student-batch assignments
- `batch_teachers` - Teacher-batch assignments
- `batch_subjects` - Subject-batch assignments
- `subject_teachers` - Teacher-subject assignments
- `timetables` - Scheduled class times

### Lectures & Recording
- `lectures` - Scheduled/completed lectures
- `lecture_recordings` - Video recordings of lectures
- `lecture_progress` - Student watch progress
- `lecture_attendance` - Attendance records with scoring

### Assignments
- `assignments` - Assignment definitions
- `assignment_submissions` - Student submissions with grades

### Examinations
- `exams` - Exam definitions
- `exam_questions` - MCQ questions
- `exam_options` - Question options with correct answers
- `exam_attempts` - Student exam attempts
- `exam_answers` - Student answers

### Communication
- `notices` - Notice board posts
- `notifications` - User notifications
- `discussions` - Discussion threads
- `discussion_replies` - Threaded replies
- `chat_messages` - Private messages

### AI & Logging
- `ai_providers` - AI API configurations
- `ai_logs` - AI usage logs
- `email_logs` - Email delivery logs
- `audit_logs` - Audit trail
- `activity_logs` - User activity
- `security_logs` - Security events
- `backups` - Backup records
