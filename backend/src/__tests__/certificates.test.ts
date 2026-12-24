import {
  GENESIS_HASH,
  createBlockHash,
  createCertificateFingerprint,
  createCredentialId,
  createSalt,
  verifyCertificateRecord,
} from '../modules/certificates/certificate.crypto';

describe('Certificate cryptographic ledger & verification', () => {
  it('verifies a valid 2-block certificate chain', () => {
    const id1 = createCredentialId();
    const salt1 = createSalt();
    const issuedAt1 = '2026-12-24T10:00:00.000Z';
    const fp1 = createCertificateFingerprint(
      {
        id: id1,
        issuer: 'K.E.S. Shroff College',
        holderName: 'Rhea Shetty',
        course: 'Bachelor of Computer Applications',
        grade: 'A+',
        issuedAt: issuedAt1,
      },
      salt1
    );
    const blockHash1 = createBlockHash(1, GENESIS_HASH, fp1, issuedAt1);

    const id2 = createCredentialId();
    const salt2 = createSalt();
    const issuedAt2 = '2026-12-24T10:05:00.000Z';
    const fp2 = createCertificateFingerprint(
      {
        id: id2,
        issuer: 'K.E.S. Shroff College',
        holderName: 'Aarav Mehta',
        course: 'B.Sc. Information Technology',
        grade: 'A',
        issuedAt: issuedAt2,
      },
      salt2
    );
    const blockHash2 = createBlockHash(2, blockHash1, fp2, issuedAt2);

    const res1 = verifyCertificateRecord(
      {
        credentialId: id1,
        studentName: 'Rhea Shetty',
        courseName: 'Bachelor of Computer Applications',
        grade: 'A+',
        issuerName: 'K.E.S. Shroff College',
        issuedAt: issuedAt1,
        completionDate: '2026-12-24',
        status: 'ISSUED',
        salt: salt1,
        fingerprint: fp1,
        blockIndex: 1,
        previousHash: GENESIS_HASH,
        blockHash: blockHash1,
      },
      GENESIS_HASH
    );

    expect(res1.valid).toBe(true);
    expect(res1.status).toBe('valid');
    expect(res1.certificate?.holderName).toBe('Rhea Shetty');

    const res2 = verifyCertificateRecord(
      {
        credentialId: id2,
        studentName: 'Aarav Mehta',
        courseName: 'B.Sc. Information Technology',
        grade: 'A',
        issuerName: 'K.E.S. Shroff College',
        issuedAt: issuedAt2,
        completionDate: '2026-12-24',
        status: 'ISSUED',
        salt: salt2,
        fingerprint: fp2,
        blockIndex: 2,
        previousHash: blockHash1,
        blockHash: blockHash2,
      },
      blockHash1
    );

    expect(res2.valid).toBe(true);
    expect(res2.status).toBe('valid');
    expect(res2.certificate?.blockIndex).toBe(2);
  });

  it('rejects tampered student grade or course with integrity_error', () => {
    const id = createCredentialId();
    const salt = createSalt();
    const issuedAt = '2026-12-24T10:00:00.000Z';
    const fp = createCertificateFingerprint(
      {
        id,
        issuer: 'K.E.S. Shroff College',
        holderName: 'Rhea Shetty',
        course: 'BCA',
        grade: 'B+',
        issuedAt,
      },
      salt
    );
    const blockHash = createBlockHash(1, GENESIS_HASH, fp, issuedAt);

    const tampered = verifyCertificateRecord(
      {
        credentialId: id,
        studentName: 'Rhea Shetty',
        courseName: 'BCA',
        grade: 'O', // tampered!
        issuerName: 'K.E.S. Shroff College',
        issuedAt,
        completionDate: '2026-12-24',
        status: 'ISSUED',
        salt,
        fingerprint: fp,
        blockIndex: 1,
        previousHash: GENESIS_HASH,
        blockHash,
      },
      GENESIS_HASH
    );

    expect(tampered.valid).toBe(false);
    expect(tampered.status).toBe('integrity_error');
  });

  it('rejects broken chain link when expectedPreviousHash mismatches', () => {
    const id = createCredentialId();
    const salt = createSalt();
    const issuedAt = '2026-12-24T10:00:00.000Z';
    const fp = createCertificateFingerprint(
      {
        id,
        issuer: 'K.E.S. Shroff College',
        holderName: 'Rhea Shetty',
        course: 'BCA',
        grade: 'A',
        issuedAt,
      },
      salt
    );
    const blockHash = createBlockHash(2, GENESIS_HASH, fp, issuedAt);

    const brokenChain = verifyCertificateRecord(
      {
        credentialId: id,
        studentName: 'Rhea Shetty',
        courseName: 'BCA',
        grade: 'A',
        issuerName: 'K.E.S. Shroff College',
        issuedAt,
        completionDate: '2026-12-24',
        status: 'ISSUED',
        salt,
        fingerprint: fp,
        blockIndex: 2,
        previousHash: GENESIS_HASH,
        blockHash,
      },
      'a'.repeat(64)
    );

    expect(brokenChain.valid).toBe(false);
    expect(brokenChain.status).toBe('integrity_error');
  });

  it('returns revoked status for revoked credentials', () => {
    const id = createCredentialId();
    const salt = createSalt();
    const issuedAt = '2026-12-24T10:00:00.000Z';
    const fp = createCertificateFingerprint(
      {
        id,
        issuer: 'K.E.S. Shroff College',
        holderName: 'Rhea Shetty',
        course: 'BCA',
        grade: 'A',
        issuedAt,
      },
      salt
    );
    const blockHash = createBlockHash(1, GENESIS_HASH, fp, issuedAt);

    const revoked = verifyCertificateRecord(
      {
        credentialId: id,
        studentName: 'Rhea Shetty',
        courseName: 'BCA',
        grade: 'A',
        issuerName: 'K.E.S. Shroff College',
        issuedAt,
        completionDate: '2026-12-24',
        status: 'REVOKED',
        revokedAt: '2026-12-25T00:00:00.000Z',
        revokedReason: 'Issued in error',
        salt,
        fingerprint: fp,
        blockIndex: 1,
        previousHash: GENESIS_HASH,
        blockHash,
      },
      GENESIS_HASH
    );

    expect(revoked.valid).toBe(false);
    expect(revoked.status).toBe('revoked');
    expect(revoked.certificate?.revokedReason).toBe('Issued in error');
  });

  it('returns not_found for null record', () => {
    expect(verifyCertificateRecord(null)).toEqual({ valid: false, status: 'not_found' });
  });
});
