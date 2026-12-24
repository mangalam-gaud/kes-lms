import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import {
  GENESIS_HASH,
  PublicVerifyResult,
  createBlockHash,
  createCertificateFingerprint,
  createCredentialId,
  createSalt,
  verifyCertificateRecord,
} from './certificate.crypto';
import { renderCertificatePdf } from './certificate.renderer';

const TEMPLATE_DIR = path.resolve(env.uploadPath, 'certificate-templates');
const CERTIFICATE_PDF_DIR = path.resolve(env.uploadPath, 'certificates');

export interface UploadTemplateInput {
  name: string;
  courseId?: string | null;
  courseName: string;
  uploadedById: string;
  fileBuffer: Buffer;
  mimeType: string;
  qrX?: number;
  qrY?: number;
  qrSize?: number;
  nameX?: number;
  nameY?: number;
  courseX?: number;
  courseY?: number;
  gradeX?: number;
  gradeY?: number;
  dateX?: number;
  dateY?: number;
}

export interface IssueCertificateInput {
  templateId?: string | null;
  studentId?: string | null;
  studentName: string;
  rollNumber?: string | null;
  courseId?: string | null;
  courseName: string;
  grade: string;
  completionDate: string;
  issuerName?: string;
  issuedById: string;
  verificationOrigin: string;
}

function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

export async function uploadTemplate(input: UploadTemplateInput) {
  if (!validateMagicBytes(input.fileBuffer, input.mimeType)) {
    throw new Error('Uploaded template file signature does not match PDF, PNG, or JPEG');
  }

  await fs.mkdir(TEMPLATE_DIR, { recursive: true });
  const ext =
    input.mimeType === 'application/pdf'
      ? '.pdf'
      : input.mimeType === 'image/png'
      ? '.png'
      : '.jpg';
  const fileName = `${createCredentialId()}${ext}`;
  const fullPath = path.join(TEMPLATE_DIR, fileName);
  await fs.writeFile(fullPath, input.fileBuffer);

  return prisma.certificateTemplate.create({
    data: {
      name: input.name.trim(),
      courseId: input.courseId || null,
      courseName: input.courseName.trim(),
      filePath: fullPath,
      mimeType: input.mimeType,
      qrX: input.qrX ?? 60,
      qrY: input.qrY ?? 54,
      qrSize: input.qrSize ?? 92,
      nameX: input.nameX ?? 421,
      nameY: input.nameY ?? 325,
      courseX: input.courseX ?? 421,
      courseY: input.courseY ?? 258,
      gradeX: input.gradeX ?? 421,
      gradeY: input.gradeY ?? 218,
      dateX: input.dateX ?? 421,
      dateY: input.dateY ?? 180,
      uploadedById: input.uploadedById,
    },
  });
}

export async function listTemplates(userId?: string, isAdmin = false) {
  return prisma.certificateTemplate.findMany({
    where: isAdmin || !userId ? { isActive: true } : { isActive: true, uploadedById: userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deleteTemplate(id: string, userId: string, isAdmin: boolean) {
  const existing = await prisma.certificateTemplate.findUnique({ where: { id } });
  if (!existing) return null;
  if (!isAdmin && existing.uploadedById !== userId) {
    throw new Error('FORBIDDEN');
  }
  await prisma.certificateTemplate.update({
    where: { id },
    data: { isActive: false },
  });
  return { deleted: true };
}

export async function issueCertificate(input: IssueCertificateInput) {
  const issuerName = (input.issuerName || 'K.E.S. Shroff College of Arts & Commerce').trim();
  const credentialId = createCredentialId();
  const salt = createSalt();
  const issuedAt = new Date();
  const issuedAtIso = issuedAt.toISOString();

  const template = input.templateId
    ? await prisma.certificateTemplate.findFirst({
        where: { id: input.templateId, isActive: true },
      })
    : null;

  let resolvedStudentId = input.studentId || null;
  if (!resolvedStudentId && input.rollNumber?.trim()) {
    const matchedStudent = await prisma.studentProfile.findUnique({
      where: { studentId: input.rollNumber.trim() },
      select: { id: true },
    });
    if (matchedStudent) {
      resolvedStudentId = matchedStudent.id;
    }
  }

  const claims = {
    id: credentialId,
    issuer: issuerName,
    holderName: input.studentName.trim(),
    course: input.courseName.trim(),
    grade: input.grade.trim(),
    issuedAt: issuedAtIso,
  };
  const fingerprint = createCertificateFingerprint(claims, salt);

  // Append atomically to the cryptographic hash chain; retry on concurrent blockIndex collision
  let created = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      created = await prisma.$transaction(async (tx) => {
        const latest = await tx.certificate.findFirst({
          orderBy: { blockIndex: 'desc' },
          select: { blockIndex: true, blockHash: true },
        });

        const blockIndex = latest ? latest.blockIndex + 1 : 1;
        const previousHash = latest ? latest.blockHash : GENESIS_HASH;
        const blockHash = createBlockHash(blockIndex, previousHash, fingerprint, issuedAtIso);

        return tx.certificate.create({
          data: {
            credentialId,
            templateId: template?.id ?? null,
            studentId: resolvedStudentId,
            studentName: input.studentName.trim(),
            rollNumber: input.rollNumber?.trim() || null,
            courseId: input.courseId || template?.courseId || null,
            courseName: input.courseName.trim(),
            grade: input.grade.trim(),
            issuerName,
            issuedById: input.issuedById,
            issuedAt,
            completionDate: input.completionDate,
            status: 'ISSUED',
            salt,
            fingerprint,
            blockIndex,
            previousHash,
            blockHash,
          },
        });
      });
      break;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'P2002' && attempt < 4) {
        continue;
      }
      throw err;
    }
  }

  if (!created) {
    throw new Error('Could not append certificate to ledger after retries');
  }

  // Render stamped PDF with QR code pointing to /verify/:credentialId
  let templateBuffer: Buffer | null = null;
  if (template?.filePath) {
    try {
      templateBuffer = await fs.readFile(template.filePath);
    } catch {
      templateBuffer = null;
    }
  }

  const verificationUrl = new URL(`/verify/${credentialId}`, input.verificationOrigin).toString();
  const pdfBuffer = await renderCertificatePdf({
    templateBuffer,
    templateMimeType: template?.mimeType ?? null,
    studentName: created.studentName,
    rollNumber: created.rollNumber,
    courseName: created.courseName,
    grade: created.grade,
    completionDate: created.completionDate,
    issuerName: created.issuerName,
    credentialId: created.credentialId,
    blockIndex: created.blockIndex,
    blockHash: created.blockHash,
    verificationUrl,
    layout: template
      ? {
          qrX: template.qrX,
          qrY: template.qrY,
          qrSize: template.qrSize,
          nameX: template.nameX,
          nameY: template.nameY,
          courseX: template.courseX,
          courseY: template.courseY,
          gradeX: template.gradeX,
          gradeY: template.gradeY,
          dateX: template.dateX,
          dateY: template.dateY,
        }
      : undefined,
  });

  await fs.mkdir(CERTIFICATE_PDF_DIR, { recursive: true });
  const pdfPath = path.join(CERTIFICATE_PDF_DIR, `${credentialId}.pdf`);
  await fs.writeFile(pdfPath, pdfBuffer);

  return prisma.certificate.update({
    where: { id: created.id },
    data: { pdfPath },
  });
}

export async function listCertificates(params: {
  studentId?: string;
  rollNumber?: string;
  issuedById?: string;
  isAdmin?: boolean;
}) {
  const where: Record<string, unknown> = {};
  if (params.studentId || params.rollNumber) {
    const orClauses: Array<Record<string, unknown>> = [];
    if (params.studentId) orClauses.push({ studentId: params.studentId });
    if (params.rollNumber) orClauses.push({ rollNumber: params.rollNumber });
    where.OR = orClauses;
  } else if (!params.isAdmin && params.issuedById) {
    where.issuedById = params.issuedById;
  }

  return prisma.certificate.findMany({
    where,
    orderBy: { blockIndex: 'desc' },
    select: {
      id: true,
      credentialId: true,
      studentId: true,
      studentName: true,
      rollNumber: true,
      courseName: true,
      grade: true,
      issuerName: true,
      issuedAt: true,
      completionDate: true,
      status: true,
      revokedAt: true,
      revokedReason: true,
      blockIndex: true,
      blockHash: true,
      previousHash: true,
      fingerprint: true,
      templateId: true,
    },
  });
}

export async function revokeCertificate(
  id: string,
  reason: string,
  actorId: string,
  isAdmin: boolean
) {
  const cert = await prisma.certificate.findUnique({ where: { id } });
  if (!cert) return null;
  if (!isAdmin && cert.issuedById !== actorId) {
    throw new Error('FORBIDDEN');
  }

  return prisma.certificate.update({
    where: { id },
    data: {
      status: 'REVOKED',
      revokedAt: new Date(),
      revokedReason: reason.trim() || 'Revoked by issuer',
    },
  });
}

export async function verifyCredentialPublic(credentialId: string): Promise<PublicVerifyResult> {
  const record = await prisma.certificate.findUnique({
    where: { credentialId },
  });

  if (!record) {
    return { valid: false, status: 'not_found' };
  }

  let expectedPrevHash = GENESIS_HASH;
  if (record.blockIndex > 1) {
    const prevBlock = await prisma.certificate.findUnique({
      where: { blockIndex: record.blockIndex - 1 },
      select: { blockHash: true },
    });
    if (!prevBlock) {
      return { valid: false, status: 'integrity_error' };
    }
    expectedPrevHash = prevBlock.blockHash;
  }

  return verifyCertificateRecord(record, expectedPrevHash);
}

export async function getCertificatePdfBuffer(
  credentialId: string,
  requestOrigin: string,
  actor: { id: string; role: string; studentProfileId?: string | null; rollNumber?: string | null }
): Promise<{ buffer: Buffer; fileName: string } | null> {
  const record = await prisma.certificate.findUnique({
    where: { credentialId },
    include: { template: true },
  });

  if (!record) return null;

  if (actor.role === 'STUDENT') {
    const matchesStudentId =
      Boolean(record.studentId) &&
      (record.studentId === actor.studentProfileId || record.studentId === actor.id);
    const matchesRoll =
      Boolean(record.rollNumber) && Boolean(actor.rollNumber) && record.rollNumber === actor.rollNumber;
    if (!matchesStudentId && !matchesRoll) {
      throw new Error('FORBIDDEN');
    }
  }

  if (record.pdfPath) {
    try {
      const existing = await fs.readFile(record.pdfPath);
      return { buffer: existing, fileName: `${record.credentialId}.pdf` };
    } catch {
      // Regenerate cleanly if file was cleaned up
    }
  }

  let templateBuffer: Buffer | null = null;
  if (record.template?.filePath) {
    try {
      templateBuffer = await fs.readFile(record.template.filePath);
    } catch {
      templateBuffer = null;
    }
  }

  const verificationUrl = new URL(`/verify/${record.credentialId}`, requestOrigin).toString();
  const buffer = await renderCertificatePdf({
    templateBuffer,
    templateMimeType: record.template?.mimeType ?? null,
    studentName: record.studentName,
    rollNumber: record.rollNumber,
    courseName: record.courseName,
    grade: record.grade,
    completionDate: record.completionDate,
    issuerName: record.issuerName,
    credentialId: record.credentialId,
    blockIndex: record.blockIndex,
    blockHash: record.blockHash,
    verificationUrl,
  });

  return { buffer, fileName: `${record.credentialId}.pdf` };
}
