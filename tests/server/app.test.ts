import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { makeApp } from '../fakes';

describe('app', () => {
  it('reports that it is healthy', async () => {
    const res = await request(makeApp()).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('only lets the browser contact our own origin in production', async () => {
    const res = await request(makeApp({ isProduction: true })).get('/api/health');
    const csp = res.headers['content-security-policy'];

    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain('http');
    expect(csp).not.toContain('upgrade-insecure-requests');
  });

  it('sends no CSP in development but keeps the other security headers', async () => {
    const res = await request(makeApp()).get('/api/health');

    expect(res.headers['content-security-policy']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
