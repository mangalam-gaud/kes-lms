# API Documentation — KES LMS v1.0

**Base URL:** `/api/v1`

---

## Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/login` | Public | Login with username/password |
| POST | `/auth/logout` | Authenticated | Logout and revoke session |
| POST | `/auth/refresh` | Cookie | Refresh access token |
| POST | `/auth/change-password` | Authenticated | Change password |
| POST | `/auth/forgot-password` | Public | Request password reset |
| POST | `/auth/reset-password` | Public | Reset password with token |
| GET | `/auth/me` | Authenticated | Get current user profile |

## Institute

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/institute` | Authenticated | Get institute info |
| POST | `/institute` | ADMIN/TEACHER | Create institute |
| PUT | `/institute/:id` | ADMIN/TEACHER | Update institute |

## Departments

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/departments` | Authenticated | List departments |
| POST | `/departments` | ADMIN | Create department |
| PUT | `/departments/:id` | ADMIN | Update department |
| DELETE | `/departments/:id` | ADMIN | Delete department |

## Academic Years

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/academic-years` | Authenticated | List academic years |
| POST | `/academic-years` | ADMIN | Create academic year |
| PUT | `/academic-years/:id` | ADMIN | Update academic year |

## Semesters

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/semesters` | Authenticated | List semesters |
| POST | `/semesters` | ADMIN | Create semester |
| PUT | `/semesters/:id` | ADMIN | Update semester |
| DELETE | `/semesters/:id` | ADMIN | Delete semester |

## Courses

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/courses` | Authenticated | List courses |
| POST | `/courses` | ADMIN/TEACHER | Create course |
| PUT | `/courses/:id` | ADMIN/TEACHER | Update course |
| DELETE | `/courses/:id` | ADMIN | Delete course |

## Subjects

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/subjects` | Authenticated | List subjects |
| POST | `/subjects` | ADMIN/TEACHER | Create subject |
| PUT | `/subjects/:id` | ADMIN/TEACHER | Update subject |
| DELETE | `/subjects/:id` | ADMIN | Delete subject |

## Students

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/students` | Authenticated | List students (paginated, filterable) |
| GET | `/students/export` | Authenticated | Export students |
| GET | `/students/:id` | Authenticated | Get student by ID |
| POST | `/students` | ADMIN/TEACHER | Create student |
| PUT | `/students/:id` | ADMIN/TEACHER | Update student |
| DELETE | `/students/:id` | ADMIN | Soft-delete student |
| PATCH | `/students/:id/restore` | ADMIN | Restore soft-deleted student |
| POST | `/students/import` | ADMIN/TEACHER | Bulk import from Excel |

## Teachers

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/teachers` | Authenticated | List teachers |
| GET | `/teachers/:id` | Authenticated | Get teacher by ID |
| POST | `/teachers` | ADMIN | Create teacher |
| PUT | `/teachers/:id` | ADMIN | Update teacher |
| DELETE | `/teachers/:id` | ADMIN | Delete teacher |
| GET | `/teachers/:id/availability` | Authenticated | Get availability slots |
| PUT | `/teachers/:id/availability` | TEACHER | Update availability |
| GET | `/teachers/:id/workload` | Authenticated | Get workload stats |
| GET | `/teachers/:id/subjects` | Authenticated | Get assigned subjects |
| GET | `/teachers/:id/batches` | Authenticated | Get assigned batches |

## Batches

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/batches` | Authenticated | List batches |
| POST | `/batches` | ADMIN | Create batch |
| PUT | `/batches/:id` | ADMIN | Update batch |
| DELETE | `/batches/:id` | ADMIN | Delete batch |
| POST | `/batches/:id/assign-teacher` | ADMIN | Assign teacher to batch |
| POST | `/batches/:id/assign-students` | ADMIN | Assign students to batch |

## Timetable

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/timetables` | Authenticated | List timetable entries |
| POST | `/timetables` | ADMIN | Create timetable entry |
| PUT | `/timetables/:id` | ADMIN | Update timetable entry |
| DELETE | `/timetables/:id` | ADMIN | Delete timetable entry |
| GET | `/timetables/teacher/:teacherId` | Authenticated | Get teacher schedule |
| GET | `/timetables/batch/:batchId` | Authenticated | Get batch schedule |

## Lectures

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/lectures` | Authenticated | List lectures |
| POST | `/lectures` | ADMIN/TEACHER | Create lecture |
| PUT | `/lectures/:id` | ADMIN/TEACHER | Update/reschedule lecture |
| DELETE | `/lectures/:id` | ADMIN | Cancel lecture |
| POST | `/lectures/:id/start` | TEACHER | Start live lecture |
| POST | `/lectures/:id/end` | TEACHER | End live lecture |
| POST | `/lectures/:id/resources` | TEACHER | Add resource to lecture |

## Recordings

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/recordings` | Authenticated | List recordings |
| GET | `/recordings/:id` | Authenticated | Get recording details |
| POST | `/recordings` | ADMIN/TEACHER | Create recording |
| DELETE | `/recordings/:id` | ADMIN/TEACHER | Delete recording |
| POST | `/recordings/:id/process` | ADMIN | Process recording |

## Resources

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/resources` | Authenticated | List resources |
| GET | `/resources/:id` | Authenticated | Get resource |
| POST | `/resources` | ADMIN/TEACHER | Upload resource |
| PUT | `/resources/:id` | ADMIN/TEACHER | Update resource |
| DELETE | `/resources/:id` | ADMIN/TEACHER | Delete resource |

## Downloads

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/downloads` | Authenticated | List all downloads |
| GET | `/downloads/my` | Authenticated | Get my downloads |
| GET | `/downloads/:id` | Authenticated | Get download record (own only) |
| POST | `/downloads` | Authenticated | Log download |
| DELETE | `/downloads/:id` | Authenticated | Delete own download record |

## Attendance

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/attendance` | Authenticated | List attendance records |
| POST | `/attendance` | ADMIN/TEACHER | Mark attendance |
| POST | `/attendance/bulk` | ADMIN/TEACHER | Bulk mark attendance |
| GET | `/attendance/lecture/:lectureId` | Authenticated | Get lecture attendance |
| GET | `/attendance/student/:studentId` | Authenticated | Get student attendance |
| GET | `/attendance/reports` | ADMIN/TEACHER | Attendance reports |

## Assignments

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/assignments` | Authenticated | List assignments |
| POST | `/assignments` | ADMIN/TEACHER | Create assignment |
| PUT | `/assignments/:id` | ADMIN/TEACHER | Update assignment |
| DELETE | `/assignments/:id` | ADMIN/TEACHER | Delete assignment |
| POST | `/assignments/:id/submit` | STUDENT | Submit assignment |
| GET | `/assignments/:id/submissions` | TEACHER | View submissions |
| PUT | `/submissions/:id/grade` | TEACHER | Grade submission |

## Exams

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/exams` | Authenticated | List exams |
| POST | `/exams` | ADMIN/TEACHER | Create exam |
| PUT | `/exams/:id` | ADMIN/TEACHER | Update exam |
| DELETE | `/exams/:id` | ADMIN | Delete exam |
| POST | `/exams/:id/attempt` | STUDENT | Start exam attempt |
| PUT | `/exams/attempts/:id/submit` | STUDENT | Submit exam attempt |
| GET | `/exams/attempts/:id` | Authenticated | Get attempt details |
| GET | `/exams/:id/results` | Authenticated | Get exam results |

## Communication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/communication/notices` | Authenticated | List notices |
| POST | `/communication/notices` | ADMIN/TEACHER | Create notice |
| PUT | `/communication/notices/:id` | ADMIN/TEACHER | Update notice |
| DELETE | `/communication/notices/:id` | ADMIN | Delete notice |
| GET | `/communication/notifications` | Authenticated | List notifications |
| PUT | `/communication/notifications/:id/read` | Authenticated | Mark notification read |
| PUT | `/communication/notifications/read-all` | Authenticated | Mark all read |
| DELETE | `/communication/notifications/:id` | Authenticated | Delete notification |

## AI

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/ai/providers` | ADMIN | List AI providers |
| POST | `/ai/providers` | ADMIN | Create AI provider |
| PUT | `/ai/providers/:id` | ADMIN | Update AI provider |
| DELETE | `/ai/providers/:id` | ADMIN | Delete AI provider |
| POST | `/ai/providers/:id/test` | ADMIN | Test provider connection |
| POST | `/ai/providers/:id/activate` | ADMIN | Activate provider |
| POST | `/ai/providers/:id/deactivate` | ADMIN | Deactivate provider |
| GET | `/ai/providers/:id/events` | ADMIN | Get provider events |
| GET | `/ai/knowledge` | TEACHER | List knowledge base |
| POST | `/ai/knowledge` | TEACHER | Upload knowledge |
| DELETE | `/ai/knowledge/:id` | TEACHER | Delete knowledge |

## AI Chat

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/ai/chat` | STUDENT | Send message to AI |
| GET | `/ai/conversations` | STUDENT | List conversations |
| GET | `/ai/conversations/:id` | STUDENT | Get conversation |
| DELETE | `/ai/conversations/:id` | STUDENT | Delete conversation |

## PWA

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/pwa/subscribe` | Authenticated | Subscribe to push |
| POST | `/pwa/unsubscribe` | Authenticated | Unsubscribe from push |
| GET | `/pwa/subscriptions` | Authenticated | Get subscriptions |
| POST | `/pwa/send` | ADMIN | Send push notification |
| GET | `/pwa/vapid-key` | Public | Get VAPID public key |
| POST | `/pwa/events` | Authenticated | Track PWA event |
| GET | `/pwa/analytics` | ADMIN | Get PWA analytics |
| GET | `/pwa/preferences` | Authenticated | Get notification prefs |
| PUT | `/pwa/preferences` | Authenticated | Update notification prefs |

## Dashboard

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/dashboard/admin` | ADMIN | Admin dashboard stats |
| GET | `/dashboard/teacher` | TEACHER | Teacher dashboard stats |
| GET | `/dashboard/student` | STUDENT | Student dashboard stats |

## System / Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | Public | Basic health check |
| GET | `/health/application` | Public | App health |
| GET | `/health/database` | Public | Database health |
| GET | `/health/storage` | Public | Storage health |
| GET | `/system/health` | Authenticated | Full system health |
| GET | `/system/backups` | ADMIN | List backups |
| POST | `/system/backups` | ADMIN | Create backup |
| POST | `/system/backups/:id/restore` | ADMIN | Restore backup |
| GET | `/system/deployment-logs` | ADMIN | Deployment activity log |
| GET | `/system/security-events` | ADMIN | Security event log |
| GET | `/system/storage` | ADMIN | Storage info |
| GET | `/system/environment` | ADMIN | Environment variables |
