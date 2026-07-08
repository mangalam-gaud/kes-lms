import { z } from 'zod';

export const createExamSchema = z.object({
  title: z.string().min(1, 'Title required').max(200, 'Title max 200 chars'),
  description: z.string().max(2000).optional().nullable(),
  instructions: z.string().max(5000).optional().nullable(),
  subjectId: z.string().uuid('Invalid subject'),
  teacherId: z.string().uuid('Invalid teacher'),
  batchId: z.string().uuid('Invalid batch'),
  durationMinutes: z.number().int().min(1, 'Min 1 minute').max(720, 'Max 720 minutes'),
  passPercentage: z.literal(40).optional(),
  totalMarks: z.number().min(0).optional(),
  startDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid start date'),
  endDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid end date'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'LIVE', 'COMPLETED', 'ARCHIVED']).optional().default('DRAFT'),
}).refine((data) => {
  return new Date(data.startDate) < new Date(data.endDate);
}, { message: 'Start date must be before end date', path: ['startDate'] });

export const updateExamSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  instructions: z.string().max(5000).optional().nullable(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  durationMinutes: z.number().int().min(1).max(720).optional(),
  passPercentage: z.literal(40).optional(),
  totalMarks: z.number().min(0).optional(),
  startDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional(),
  endDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'LIVE', 'COMPLETED', 'ARCHIVED']).optional(),
});

export const examQuerySchema = z.object({
  search: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'LIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const createQuestionSchema = z.object({
  questionText: z.string().min(1, 'Question text required'),
  questionType: z.enum(['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER']),
  marks: z.number().min(1, 'Min 1 mark').max(100, 'Max 100 marks'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  options: z.any().optional(),
  correctAnswer: z.string().optional().nullable(),
  explanation: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
  subjectId: z.string().uuid('Invalid subject'),
  teacherId: z.string().uuid('Invalid teacher'),
});

export const updateQuestionSchema = z.object({
  questionText: z.string().min(1).optional(),
  questionType: z.enum(['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER']).optional(),
  marks: z.number().min(1).max(100).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  options: z.any().optional().nullable(),
  correctAnswer: z.string().optional().nullable(),
  explanation: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
});

export const questionQuerySchema = z.object({
  search: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  questionType: z.enum(['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER']).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const startExamSchema = z.object({}).optional();

export const saveAnswerSchema = z.object({
  questionId: z.string().uuid('Invalid question'),
  selectedOption: z.string().optional().nullable(),
  answerText: z.string().optional().nullable(),
  answerState: z.string().optional().default('NOT_VISITED'),
});

export const saveAnswersSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string().uuid(),
    answer: z.string().optional().nullable(),
    answerState: z.string().optional(),
  })),
});

export const antiCheatSchema = z.object({
  eventType: z.string().min(1, 'Event type required'),
  details: z.any().optional(),
});

export const examReportQuerySchema = z.object({
  examId: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});
