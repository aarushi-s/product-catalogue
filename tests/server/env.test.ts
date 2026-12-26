import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../server/config/env';

describe('loadEnv', () => {
  it('uses the configured sales inbox and fills in local defaults', () => {
    const env = loadEnv({ SALES_INBOX_EMAIL: 'team@shop.test' });

    expect(env.SALES_INBOX_EMAIL).toBe('team@shop.test');
    expect(env.PORT).toBe(3000);
    expect(env.PRODUCT_API_TIMEOUT_MS).toBe(5000);
  });

  it('refuses to start without a sales inbox', () => {
    expect(() => loadEnv({ SALES_INBOX_EMAIL: '' })).toThrow(/SALES_INBOX_EMAIL/);
  });

  it('names the setting that is invalid', () => {
    expect(() => loadEnv({ SALES_INBOX_EMAIL: 'team@shop.test', PORT: 'abc' })).toThrow(/PORT/);
  });

  it('treats blank optional settings as not set', () => {
    expect(loadEnv({ SALES_INBOX_EMAIL: 'team@shop.test', SMTP_USER: '' }).SMTP_USER).toBeUndefined();
  });

  it('accepts a complete SMTP login but refuses half of one', () => {
    const base = { SALES_INBOX_EMAIL: 'team@shop.test', SMTP_USER: 'mailer' };

    expect(loadEnv({ ...base, SMTP_PASSWORD: 'example' }).SMTP_USER).toBe('mailer');
    expect(() => loadEnv(base)).toThrow(/SMTP_USER and SMTP_PASSWORD/);
  });
});
