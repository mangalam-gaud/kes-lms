import { Router, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate, requirePermission } from '../../middleware/auth';
import { certificateVerifyLimiter } from '../../middleware/rateLimiter';
import { PERMISSIONS } from '../../config/rbac';
import { env } from '../../config/env';
import { prisma } from '../../config/database';
import * as service from './certificates.service';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only PDF, PNG, and JPEG certificate templates are allowed'));
      return;
    }
    cb(null, true);
  },
});

const issueSchema = z.object({
  templateId: z.string().uuid().optional().nullable(),
  studentId: z.string().optional().nullable(),
  studentName: z.string().trim().min(2).max(160),
  rollNumber: z.string().trim().max(64).optional().nullable(),
  courseId: z.string().optional().nullable(),
  courseName: z.string().trim().min(2).max(160),
  grade: z.string().trim().min(1).max(32),
  completionDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Completion date must be YYYY-MM-DD'),
});

const revokeSchema = z.object({
  reason: z.string().trim().min(3).max(240).default('Revoked by issuer'),
});

function resolveOrigin(req: Request): string {
  const explicit = [process.env.APP_ORIGIN, process.env.FRONTEND_URL, ...env.corsOrigin.split(',')]
    .map((s) => (s || '').trim())
    .filter(Boolean);
  for (const candidate of explicit) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid origin entries like '*'
    }
  }
  if (!env.isProduction()) {
    const proto = req.protocol || 'http';
    const host = req.get('host') || 'localhost:5173';
    return `${proto}://${host}`;
  }
  return 'http://localhost:5173';
}

// PUBLIC: Verify a credential ID & cryptographic block chain
router.get(
  '/verify/:credentialId',
  certificateVerifyLimiter,
  async (req: Request, res: Response): Promise<void> => {
  try {
    const credentialId = String(req.params.credentialId || '').trim();
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(credentialId)) {
      res.status(404).json({ valid: false, status: 'not_found' });
      return;
    }
    const result = await service.verifyCredentialPublic(credentialId);
    res.status(result.status === 'not_found' ? 404 : 200).json(result);
  } catch {
    res.status(500).json({ message: 'Unable to verify certificate right now' });
  }
});

// PROTECTED: Student — list own issued certificates
router.get(
  '/my',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_SELF),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: req.user!.id },
        select: { id: true, studentId: true },
      });
      const certificates = await service.listCertificates({
        studentId: profile?.id || req.user!.id,
        rollNumber: profile?.studentId,
      });
      res.json({ certificates });
    } catch {
      res.status(500).json({ message: 'Failed to load certificates' });
    }
  }
);

// PROTECTED: Teacher/Admin — list certificate templates
router.get(
  '/templates',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_READ),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const templates = await service.listTemplates(req.user!.id, req.user!.role === 'ADMIN');
      res.json({ templates });
    } catch {
      res.status(500).json({ message: 'Failed to load certificate templates' });
    }
  }
);

// PROTECTED: Teacher/Admin — upload a PDF/PNG/JPG certificate format template
router.post(
  '/templates',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_MANAGE),
  upload.single('template'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ message: 'Template file (PDF, PNG, or JPEG) is required' });
        return;
      }

      const body = req.body as Record<string, string | undefined>;
      const name = String(body.name || '').trim();
      const courseName = String(body.courseName || '').trim();
      if (!name || !courseName) {
        res.status(400).json({ message: 'Template name and course name are required' });
        return;
      }

      const num = (val: string | undefined, fallback: number): number => {
        const parsed = Number(val);
        return Number.isFinite(parsed) ? parsed : fallback;
      };

      const template = await service.uploadTemplate({
        name,
        courseId: body.courseId || null,
        courseName,
        uploadedById: req.user!.id,
        fileBuffer: req.file.buffer,
        mimeType: req.file.mimetype,
        qrX: num(body.qrX, 60),
        qrY: num(body.qrY, 54),
        qrSize: num(body.qrSize, 92),
        nameX: num(body.nameX, 421),
        nameY: num(body.nameY, 325),
        courseX: num(body.courseX, 421),
        courseY: num(body.courseY, 258),
        gradeX: num(body.gradeX, 421),
        gradeY: num(body.gradeY, 218),
        dateX: num(body.dateX, 421),
        dateY: num(body.dateY, 180),
      });

      res.status(201).json({ template });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload template';
      res.status(400).json({ message: msg });
    }
  }
);

router.delete(
  '/templates/:id',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_MANAGE),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await service.deleteTemplate(
        req.params.id,
        req.user!.id,
        req.user!.role === 'ADMIN'
      );
      if (!result) {
        res.status(404).json({ message: 'Template not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      if (err instanceof Error && err.message === 'FORBIDDEN') {
        res.status(403).json({ message: 'Forbidden' });
        return;
      }
      res.status(500).json({ message: 'Failed to delete template' });
    }
  }
);

// PROTECTED: Teacher/Admin — list issued certificates & block chain ledger
router.get(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_READ),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const certificates = await service.listCertificates({
        issuedById: req.user!.id,
        isAdmin: req.user!.role === 'ADMIN',
      });
      res.json({ certificates });
    } catch {
      res.status(500).json({ message: 'Failed to load certificates' });
    }
  }
);

// PROTECTED: Teacher/Admin — issue certificate & anchor block hash
router.post(
  '/issue',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_ISSUE),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = issueSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          message: parsed.error.issues[0]?.message || 'Invalid certificate input',
        });
        return;
      }

      const certificate = await service.issueCertificate({
        ...parsed.data,
        issuedById: req.user!.id,
        verificationOrigin: resolveOrigin(req),
      });

      res.status(201).json({ certificate });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to issue certificate';
      res.status(400).json({ message: msg });
    }
  }
);

// PROTECTED: Teacher/Admin — revoke certificate
router.patch(
  '/:id/revoke',
  authenticate,
  requirePermission(PERMISSIONS.CERTIFICATES_MANAGE),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = revokeSchema.safeParse(req.body || {});
      const reason = parsed.success ? parsed.data.reason : 'Revoked by issuer';
      const updated = await service.revokeCertificate(
        req.params.id,
        reason,
        req.user!.id,
        req.user!.role === 'ADMIN'
      );
      if (!updated) {
        res.status(404).json({ message: 'Certificate not found' });
        return;
      }
      res.json({ certificate: updated });
    } catch (err) {
      if (err instanceof Error && err.message === 'FORBIDDEN') {
        res.status(403).json({ message: 'Forbidden' });
        return;
      }
      res.status(500).json({ message: 'Failed to revoke certificate' });
    }
  }
);

// PROTECTED: Download stamped PDF certificate with embedded QR code
router.get(
  '/:credentialId/pdf',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const studentProfile =
        req.user!.role === 'STUDENT'
          ? await prisma.studentProfile.findUnique({
              where: { userId: req.user!.id },
              select: { id: true, studentId: true },
            })
          : null;

      const file = await service.getCertificatePdfBuffer(
        req.params.credentialId,
        resolveOrigin(req),
        {
          id: req.user!.id,
          role: req.user!.role,
          studentProfileId: studentProfile?.id ?? null,
          rollNumber: studentProfile?.studentId ?? null,
        }
      );

      if (!file) {
        res.status(404).json({ message: 'Certificate not found' });
        return;
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
      res.send(file.buffer);
    } catch (err) {
      if (err instanceof Error && err.message === 'FORBIDDEN') {
        res.status(403).json({ message: 'Forbidden' });
        return;
      }
      res.status(500).json({ message: 'Failed to generate certificate PDF' });
    }
  }
);

export default router;
