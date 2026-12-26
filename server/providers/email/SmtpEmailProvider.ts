import nodemailer, { type Transporter } from 'nodemailer';
import type { EmailMessage, EmailProvider } from './EmailProvider';

export interface SmtpOptions {
  host: string;
  port: number;
  /** Leave out for a server that needs no login, such as a local Mailpit. */
  auth?: { user: string; pass: string };
  from: string;
  timeoutMs: number;
}

export class SmtpEmailProvider implements EmailProvider {
  private readonly transport: Transporter;

  constructor(private readonly options: SmtpOptions) {
    this.transport = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      auth: options.auth,
      // Port 465 is encrypted from the start. Other ports upgrade when the server offers it.
      secure: options.port === 465,
      // Never send a password over an unencrypted connection.
      requireTLS: options.auth !== undefined,
      // The defaults are minutes long, and a customer is waiting for the answer.
      connectionTimeout: options.timeoutMs,
      greetingTimeout: options.timeoutMs,
      socketTimeout: options.timeoutMs,
    });
  }

  async send({ to, replyTo, subject, text }: EmailMessage): Promise<void> {
    // Rejects if the server refuses the message or its only recipient.
    await this.transport.sendMail({ from: this.options.from, to, replyTo, subject, text });
  }
}
