import { z } from 'zod';

const port = z.coerce.number().int().min(1).max(65535);

const positiveInt = z.coerce.number().int().positive();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: port.default(3000),
    PRODUCT_API_URL: z.url({ protocol: /^https?$/ }).default('https://fakestoreapi.com'),
    PRODUCT_API_TIMEOUT_MS: positiveInt.default(5000),
    PRODUCT_CACHE_TTL_MS: positiveInt.default(60_000),
    PRODUCT_CACHE_MAX_ENTRIES: positiveInt.default(100),
    IMAGE_CACHE_TTL_MS: positiveInt.default(3_600_000),
    IMAGE_CACHE_MAX_ENTRIES: positiveInt.default(50),
    // No default: a wrong or missing inbox would silently lose enquiries.
    SALES_INBOX_EMAIL: z.email(),
    MAIL_FROM: z.email().default('catalogue@example.com'),
    SMTP_HOST: z.string().default('localhost'),
    SMTP_PORT: port.default(1025),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_TIMEOUT_MS: positiveInt.default(10_000),
    ENQUIRY_RATE_WINDOW_MS: positiveInt.default(900_000),
    ENQUIRY_RATE_MAX: positiveInt.default(10),
    TRUSTED_PROXIES: z.coerce.number().int().min(0).default(0),
  })
  // Half a login would otherwise be ignored, and every enquiry would then fail.
  .refine((env) => Boolean(env.SMTP_USER) === Boolean(env.SMTP_PASSWORD), {
    path: ['SMTP_USER'],
    message: 'Set both SMTP_USER and SMTP_PASSWORD, or neither',
  });

export type Env = z.infer<typeof envSchema>;

/** Validates settings at startup, so a bad value fails immediately and by name. */
export function loadEnv(source: Record<string, string | undefined>): Env {
  // Treat "SMTP_USER=" in a .env file as not set.
  const provided = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = envSchema.safeParse(provided);

  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid configuration:\n${problems.join('\n')}`);
  }
  return result.data;
}
