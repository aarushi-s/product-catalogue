import nodemailer from 'nodemailer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SmtpEmailProvider } from '../../server/providers/email/SmtpEmailProvider';

const sendMail = vi.hoisted(() => vi.fn());
vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }));

const options = { host: 'mail.test', port: 587, from: 'shop@shop.test', timeoutMs: 10_000 };
const message = {
  to: 'sales@shop.test',
  replyTo: { name: 'Sam Lee', address: 'sam@example.com' },
  subject: 'Product enquiry',
  text: 'Hello',
};

afterEach(() => void vi.clearAllMocks());

describe('SmtpEmailProvider', () => {
  it('sends a plain-text message from the configured address', async () => {
    sendMail.mockResolvedValue({});
    await new SmtpEmailProvider(options).send(message);

    expect(sendMail).toHaveBeenCalledExactlyOnceWith({ from: 'shop@shop.test', ...message });
  });

  it('passes a failure on to the caller', async () => {
    sendMail.mockRejectedValue(new Error('refused'));
    await expect(new SmtpEmailProvider(options).send(message)).rejects.toThrow('refused');
  });

  it('uses the configured server and gives up after the timeout', () => {
    new SmtpEmailProvider(options);
    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'mail.test',
      port: 587,
      auth: undefined,
      secure: false,
      requireTLS: false,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
  });

  it('insists on encryption when there is a login', () => {
    const auth = { user: 'mailer', pass: 'example' };
    new SmtpEmailProvider({ ...options, auth });
    expect(nodemailer.createTransport).toHaveBeenLastCalledWith(
      expect.objectContaining({ auth, requireTLS: true }),
    );

    new SmtpEmailProvider({ ...options, auth, port: 465 });
    expect(nodemailer.createTransport).toHaveBeenLastCalledWith(
      expect.objectContaining({ secure: true }),
    );
  });
});
