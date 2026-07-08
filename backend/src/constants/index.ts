export const APP_NAME = 'KES LMS';
export const APP_VERSION = '1.0.0';

export const ROLES = {
  ADMIN: 'ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
} as const;

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  LOCKED: 'LOCKED',
  SUSPENDED: 'SUSPENDED',
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

export const CACHE_TTL = {
  SHORT: 60,
  MEDIUM: 300,
  LONG: 3600,
  DAY: 86400,
} as const;

export const UPLOAD_PATHS = {
  PROFILE_IMAGES: 'profile-images',
  ASSIGNMENTS: 'assignments',
  RESOURCES: 'resources',
  RECORDINGS: 'recordings',
  REPORTS: 'reports',
  AI_DOCUMENTS: 'ai-documents',
} as const;
