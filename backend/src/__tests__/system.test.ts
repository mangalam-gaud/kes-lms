import { SystemService } from '../modules/system/service';

describe('SystemService security & reliability', () => {
  const service = new SystemService();

  it('rejects path-traversal backup identifiers', async () => {
    await expect(service.restoreBackup('../etc/passwd')).rejects.toThrow('Invalid backup identifier');
    await expect(service.restoreBackup('..\\windows\\system32')).rejects.toThrow('Invalid backup identifier');
  });

  it('returns runtime health info without failing on Windows or containers', async () => {
    const health = await service.getAppHealth();
    expect(health.status).toBe('running');
    expect(typeof health.uptime).toBe('number');
    expect(health.nodeVersion).toMatch(/^v\d+/);
  });

  it('always redacts secrets in getEnvInfo even if showSecrets=true is passed', () => {
    const prevJwt = process.env.JWT_ACCESS_SECRET;
    const prev2fa = process.env.TWO_FACTOR_ENCRYPTION_KEY;
    const prevCookie = process.env.COOKIE_SECRET;
    process.env.JWT_ACCESS_SECRET = 'super-secret-jwt';
    process.env.TWO_FACTOR_ENCRYPTION_KEY = 'super-secret-2fa';
    process.env.COOKIE_SECRET = 'super-secret-cookie';

    try {
      const info = service.getEnvInfo(true);
      expect(info.JWT_ACCESS_SECRET).toBe('***');
      expect(info.TWO_FACTOR_ENCRYPTION_KEY).toBe('***');
      expect(info.COOKIE_SECRET).toBe('***');
    } finally {
      if (prevJwt === undefined) delete process.env.JWT_ACCESS_SECRET;
      else process.env.JWT_ACCESS_SECRET = prevJwt;
      if (prev2fa === undefined) delete process.env.TWO_FACTOR_ENCRYPTION_KEY;
      else process.env.TWO_FACTOR_ENCRYPTION_KEY = prev2fa;
      if (prevCookie === undefined) delete process.env.COOKIE_SECRET;
      else process.env.COOKIE_SECRET = prevCookie;
    }
  });
});
