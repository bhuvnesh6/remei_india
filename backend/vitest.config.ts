import { defineConfig } from 'vitest/config'

// TEST_DATABASE_URL must point at a disposable database: the tests wipe it.
const url = process.env.TEST_DATABASE_URL
if (!url || !/test/i.test(url)) throw new Error('Set TEST_DATABASE_URL to a disposable database whose name contains "test" (migrations applied)')

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'], fileParallelism: false, hookTimeout: 60_000, testTimeout: 30_000,
    env: { NODE_ENV: 'test', DATABASE_URL: url, AUTH_SECRET: 'test-secret-test-secret-test-secret-1234', LOG_LEVEL: process.env.TEST_LOG ?? 'silent', UPLOAD_STORAGE_PATH: './.test-uploads' },
  },
})
