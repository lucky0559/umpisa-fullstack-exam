import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // `?? ''` lets `prisma generate` run during `pnpm install` before any .env exists.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
