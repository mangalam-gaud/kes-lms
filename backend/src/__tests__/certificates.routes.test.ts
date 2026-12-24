import express from 'express';
import http from 'node:http';
import certificateRoutes from '../modules/certificates/certificates.routes';
import * as certService from '../modules/certificates/certificates.service';

jest.mock('../middleware/auth', () => ({
  authenticate: (req: express.Request, _res: express.Response, next: express.NextFunction) => {
    const roleHeader = String(req.headers['x-test-role'] || 'TEACHER');
    const userId = String(req.headers['x-test-user-id'] || 'user-1');
    req.user = {
      id: userId,
      username: 'test.user',
      email: 'test@kesshroff.edu',
      role: roleHeader,
      permissions: [],
    };
    next();
  },
  requirePermission: () => (_req: express.Request, _res: express.Response, next: express.NextFunction) =>
    next(),
}));

jest.mock('../config/database', () => ({
  prisma: {
    studentProfile: {
      findUnique: jest.fn(async () => ({ id: 'stu-profile-1', studentId: 'ROLL-101' })),
    },
  },
}));

jest.mock('../modules/certificates/certificates.service');

const mockedService = certService as jest.Mocked<typeof certService>;

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/certificates', certificateRoutes);
  return app;
}

async function sendRequest(
  app: express.Express,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', async () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('Failed to bind test server'));
        return;
      }
      try {
        const res = await fetch(`http://127.0.0.1:${addr.port}${path}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        const contentType = res.headers.get('content-type') || '';
        const parsed = contentType.includes('application/json') ? await res.json() : await res.text();
        resolve({ status: res.status, body: parsed });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

describe('Certificate HTTP routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 404 for malformed credential IDs on public verification', async () => {
    const app = createTestApp();
    const res = await sendRequest(app, 'GET', '/api/v1/certificates/verify/bad');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ valid: false, status: 'not_found' });
  });

  it('returns 200 valid payload for verified credential', async () => {
    mockedService.verifyCredentialPublic.mockResolvedValue({
      valid: true,
      status: 'valid',
      certificate: {
        id: 'valid_credential_1234',
        holderName: 'Rhea Shetty',
        rollNumber: 'ROLL-101',
        issuer: 'K.E.S. Shroff College',
        course: 'BCA',
        grade: 'A+',
        completionDate: '2026-12-24',
        issuedAt: '2026-12-24T10:00:00.000Z',
        blockIndex: 1,
        blockHash: 'a'.repeat(64),
        previousHash: '0'.repeat(64),
        fingerprint: 'b'.repeat(64),
      },
    });

    const app = createTestApp();
    const res = await sendRequest(app, 'GET', '/api/v1/certificates/verify/valid_credential_1234');
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.certificate.holderName).toBe('Rhea Shetty');
  });

  it('rejects certificate issuance with invalid completionDate format', async () => {
    const app = createTestApp();
    const res = await sendRequest(app, 'POST', '/api/v1/certificates/issue', {
      studentName: 'Rhea Shetty',
      courseName: 'BCA',
      grade: 'A+',
      completionDate: '24/12/2026',
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/YYYY-MM-DD/);
  });

  it('issues certificate when valid payload is supplied', async () => {
    mockedService.issueCertificate.mockResolvedValue({
      id: 'cert-uuid-1',
      credentialId: 'issued_id_12345678',
      blockIndex: 1,
    } as any);

    const app = createTestApp();
    const res = await sendRequest(app, 'POST', '/api/v1/certificates/issue', {
      studentName: 'Rhea Shetty',
      rollNumber: 'ROLL-101',
      courseName: 'BCA',
      grade: 'A+',
      completionDate: '2026-12-24',
    });
    expect(res.status).toBe(201);
    expect(res.body.certificate.credentialId).toBe('issued_id_12345678');
  });

  it('returns 403 when student tries to download another student PDF', async () => {
    mockedService.getCertificatePdfBuffer.mockRejectedValue(new Error('FORBIDDEN'));
    const app = createTestApp();
    const res = await sendRequest(
      app,
      'GET',
      '/api/v1/certificates/other_student_cert/pdf',
      undefined,
      { 'x-test-role': 'STUDENT' }
    );
    expect(res.status).toBe(403);
  });
});
