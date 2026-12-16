import { z } from 'zod';

export const ENV = Symbol('ENV');

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v ? v : undefined));

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_HOURS: z.coerce.number().positive().default(8),
  WEB_ORIGINS: z.string().default('http://localhost:3000,http://127.0.0.1:3000'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  VAPID_PUBLIC_KEY: optionalString,
  VAPID_PRIVATE_KEY: optionalString,
  VAPID_SUBJECT: z.string().default('mailto:admin@pirma.local'),
});

export interface Env {
  NODE_ENV: string;
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_HOURS: number;
  WEB_ORIGINS: string[];
  COOKIE_SECURE: boolean;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT: string;
}

const DEV_SECRET = 'dev-only-insecure-secret-change-me';

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${detail}`);
  }
  const v = parsed.data;
  if (v.NODE_ENV === 'production' && !v.JWT_SECRET) {
    throw new Error('Invalid environment: JWT_SECRET is required in production');
  }
  return {
    ...v,
    JWT_SECRET: v.JWT_SECRET || DEV_SECRET,
    WEB_ORIGINS: v.WEB_ORIGINS.split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  };
}
