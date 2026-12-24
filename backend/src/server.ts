import { createApp, logger } from './app.js'
import { env } from './config/env.js'
import { db } from './services/db.js'

const server = createApp().listen(env.BACKEND_PORT, env.BACKEND_HOST, () => logger.info(`API listening on ${env.BACKEND_HOST}:${env.BACKEND_PORT}`))
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  logger.info(`${signal} received, shutting down`)
  server.close(async () => { await db.$disconnect(); process.exit(0) })
  setTimeout(() => process.exit(1), 10_000).unref()
})
