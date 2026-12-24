import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const HEX_64_PATTERN = /^[a-f0-9]{64}$/i;
export const GENESIS_HASH = '0'.repeat(64);

export interface CertificateClaims {
  id: string;
  issuer: string;
  holderName: string;
  course: string;
  grade: string;
  issuedAt: string;
}

export function createCredentialId(): string {
  return randomBytes(24).toString('base64url');
}

export function createSalt(): string {
  return randomBytes(32).toString('hex');
}

function canonicalizeClaims(claims: CertificateClaims): string {
  const fields: Array<keyof CertificateClaims> = [
    'id',
    'issuer',
    'holderName',
    'course',
    'grade',
    'issuedAt',
  ];
  const values = fields.map((field) => {
    const val = claims[field];
    if (typeof val !== 'string' || val.trim().length === 0) {
      throw new TypeError(`Certificate claim "${field}" must be a non-empty string`);
    }
    return val.trim();
  });

  if (Number.isNaN(Date.parse(claims.issuedAt))) {
    throw new TypeError('Certificate issue date must be valid');
  }

  return JSON.stringify(values);
}

export function createCertificateFingerprint(claims: CertificateClaims, salt: string): string {
  if (!HEX_64_PATTERN.test(salt)) {
    throw new TypeError('Certificate salt must be 32 bytes encoded as hex');
  }
  const canonicalClaims = canonicalizeClaims(claims);
  return createHash('sha256')
    .update('kes-certificate-record:v1\0', 'utf8')
    .update(Buffer.from(salt, 'hex'))
    .update('\0', 'utf8')
    .update(canonicalClaims, 'utf8')
    .digest('hex');
}

export function createBlockHash(
  blockIndex: number,
  previousHash: string,
  fingerprint: string,
  issuedAtIso: string
): string {
  if (!Number.isInteger(blockIndex) || blockIndex < 1) {
    throw new TypeError('Block index must be a positive integer');
  }
  if (!HEX_64_PATTERN.test(previousHash) || !HEX_64_PATTERN.test(fingerprint)) {
    throw new TypeError('Hashes must be 64-character hex strings');
  }
  return createHash('sha256')
    .update(`kes-cert-chain:v1\0${blockIndex}\0${previousHash}\0${fingerprint}\0${issuedAtIso}`, 'utf8')
    .digest('hex');
}

export function safeHexEqual(left: string, right: string): boolean {
  if (!HEX_64_PATTERN.test(left) || !HEX_64_PATTERN.test(right)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}

export interface VerifiableCertificateRecord {
  credentialId: string;
  studentName: string;
  rollNumber?: string | null;
  courseName: string;
  grade: string;
  issuerName: string;
  issuedAt: Date | string;
  completionDate: string;
  status: 'ISSUED' | 'REVOKED';
  revokedAt?: Date | string | null;
  revokedReason?: string | null;
  salt: string;
  fingerprint: string;
  blockIndex: number;
  previousHash: string;
  blockHash: string;
}

export type PublicVerifyStatus = 'valid' | 'revoked' | 'integrity_error' | 'not_found';

export interface PublicVerifyResult {
  valid: boolean;
  status: PublicVerifyStatus;
  certificate?: {
    id: string;
    holderName: string;
    rollNumber?: string | null;
    issuer: string;
    course: string;
    grade: string;
    completionDate: string;
    issuedAt: string;
    blockIndex: number;
    blockHash: string;
    previousHash: string;
    fingerprint: string;
    revokedAt?: string | null;
    revokedReason?: string | null;
  };
}

export function verifyCertificateRecord(
  record: VerifiableCertificateRecord | null | undefined,
  expectedPreviousHash?: string
): PublicVerifyResult {
  if (!record) {
    return { valid: false, status: 'not_found' };
  }

  const issuedAtIso =
    record.issuedAt instanceof Date
      ? record.issuedAt.toISOString()
      : new Date(record.issuedAt).toISOString();

  const claims: CertificateClaims = {
    id: record.credentialId,
    issuer: record.issuerName,
    holderName: record.studentName,
    course: record.courseName,
    grade: record.grade,
    issuedAt: issuedAtIso,
  };

  let expectedFingerprint: string;
  let expectedBlockHash: string;
  try {
    expectedFingerprint = createCertificateFingerprint(claims, record.salt);
    expectedBlockHash = createBlockHash(
      record.blockIndex,
      record.previousHash,
      expectedFingerprint,
      issuedAtIso
    );
  } catch {
    return { valid: false, status: 'integrity_error' };
  }

  const fingerprintMatches = safeHexEqual(record.fingerprint, expectedFingerprint);
  const blockMatches = safeHexEqual(record.blockHash, expectedBlockHash);
  const chainMatches = expectedPreviousHash
    ? safeHexEqual(record.previousHash, expectedPreviousHash)
    : true;

  if (!fingerprintMatches || !blockMatches || !chainMatches) {
    return { valid: false, status: 'integrity_error' };
  }

  const publicSummary = {
    id: record.credentialId,
    holderName: record.studentName,
    rollNumber: record.rollNumber ?? null,
    issuer: record.issuerName,
    course: record.courseName,
    grade: record.grade,
    completionDate: record.completionDate,
    issuedAt: issuedAtIso,
    blockIndex: record.blockIndex,
    blockHash: record.blockHash,
    previousHash: record.previousHash,
    fingerprint: record.fingerprint,
    revokedAt: record.revokedAt
      ? record.revokedAt instanceof Date
        ? record.revokedAt.toISOString()
        : String(record.revokedAt)
      : null,
    revokedReason: record.revokedReason ?? null,
  };

  if (record.status === 'REVOKED') {
    return {
      valid: false,
      status: 'revoked',
      certificate: publicSummary,
    };
  }

  return {
    valid: true,
    status: 'valid',
    certificate: publicSummary,
  };
}
