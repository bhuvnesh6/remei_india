import express, { Router } from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { pino } from 'pino'
import { pinoHttp } from 'pino-http'
import { randomUUID } from 'node:crypto'
import { env } from './config/env.js'
import { db } from './services/db.js'
import { errorHandler } from './middleware/error.js'
import { requireLocation, requireUser } from './modules/auth/context.js'
import { auth } from './modules/auth/routes.js'
import { locations, settings } from './modules/locations/routes.js'
import { roles } from './modules/roles/routes.js'
import { users } from './modules/users/routes.js'
import { records } from './modules/common/routes.js'
import { meta } from './modules/common/meta.js'
import { openapi } from './modules/common/openapi.js'
import { reviews } from './modules/reviews/routes.js'
import { sync } from './modules/sync/routes.js'
import { dashboard } from './modules/dashboard/routes.js'
import { reports } from './modules/reports/routes.js'
import { auditLogs } from './modules/audit-logs/routes.js'
import { attachments } from './modules/attachments/routes.js'
import { AppError } from './utils/errors.js'

export const logger = pino({ level: env.LOG_LEVEL, redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'] })

export function createApp() {
  const app = express()
  app.set('trust proxy', 'loopback, uniquelocal')
  app.use(helmet())
  app.use(pinoHttp({ logger, genReqId: () => randomUUID(), serializers: { req: (r) => ({ id: r.id, method: r.method, url: r.url.split('?')[0] }), res: (r) => ({ statusCode: r.statusCode }) } }))
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  const api = Router()
  api.get('/health', async (_req, res) => {
    try { await db.$queryRaw`SELECT 1`; res.json({ status: 'ok', database: 'up' }) }
    catch { res.status(503).json({ status: 'error', database: 'down' }) }
  })
  // CSRF: browsers cannot add a custom header cross-origin without a CORS preflight, which is never allowed.
  api.use((req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !req.get('x-requested-with')) throw new AppError(403, 'CSRF', 'Missing X-Requested-With header')
    next()
  })
  api.use('/auth', auth)
  api.use(locations, settings, roles)
  api.get('/openapi.json', requireUser, (_req, res) => { res.json(openapi()) })
  // Everything below is scoped to one location.
  api.use(requireUser, requireLocation, meta, users, reviews, sync, dashboard, reports, auditLogs, attachments, records)
  api.use(() => { throw new AppError(404, 'NOT_FOUND', 'Unknown endpoint') })
  app.use('/api/v1', api)
  app.use(errorHandler)
  return app
}
