import EventEmitter from 'events';

export const eventBus = new EventEmitter();
eventBus.setMaxListeners(50);

export const EVENTS = {
  USER_CREATED: 'user:created',
  STUDENT_CREATED: 'student:created',
  TEACHER_CREATED: 'teacher:created',
  LECTURE_STARTED: 'lecture:started',
  LECTURE_ENDED: 'lecture:ended',
  ATTENDANCE_RECORDED: 'attendance:recorded',
  ASSIGNMENT_SUBMITTED: 'assignment:submitted',
  EXAM_SUBMITTED: 'exam:submitted',
  NOTICE_PUBLISHED: 'notice:published',
  DISCUSSION_CREATED: 'discussion:created',
  AI_PROVIDER_FAILED: 'ai:provider:failed',
  AI_PROVIDER_RECOVERED: 'ai:provider:recovered',

  PASSWORD_RESET_REQUESTED: 'email:password-reset',
  EMAIL_VERIFICATION_REQUESTED: 'email:email-verify',
} as const;
