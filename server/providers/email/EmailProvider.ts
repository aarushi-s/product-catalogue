export interface EmailMessage {
  to: string;
  /** Who a reply should go to. */
  replyTo: { name: string; address: string };
  subject: string;
  /** Plain text only, so nothing a customer types can become markup. */
  text: string;
}

/**
 * How email is sent. To change the service, write another implementation.
 *
 * `send` must resolve only once the message has been accepted for delivery, and must
 * reject in every other case. Customers are told "Thank you" on the strength of this.
 */
export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}
