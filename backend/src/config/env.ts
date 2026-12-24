import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BACKEND_PORT: z.coerce.number().default(4000),
  BACKEND_HOST: z.string().default('127.0.0.1'),
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default('http://localhost:3000'),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),
  SESSION_DURATION_HOURS: z.coerce.number().positive().default(24),
  UPLOAD_STORAGE_PATH: z.string().default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
  LOG_LEVEL: z.string().default('info'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}
if (parsed.data.NODE_ENV === 'production' && parsed.data.AUTH_SECRET.startsWith('REPLACE')) {
  console.error('AUTH_SECRET still has the placeholder value')
  process.exit(1)
}
export const env = parsed.data
