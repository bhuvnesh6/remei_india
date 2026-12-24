import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { env } from '../../config/env.js'
import { sha256 } from '../../utils/crypto.js'
import { AppError, badRequest } from '../../utils/errors.js'
import { COOKIE, buildContext, requireUser } from './context.js'

export const password = z.string().min(10, 'Use at least 10 characters').max(72)
export const hashPassword = (p: string) => bcrypt.hash(p, 12)
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)
const secure = env.APP_URL.startsWith('https://')
const cookie = { httpOnly: true, sameSite: 'lax' as const, secure, path: '/' }

export const auth = Router()
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, keyGenerator: (req) => `${req.ip}:${String(req.body?.email ?? '').toLowerCase()}`, validate: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } } })

auth.post('/login', limiter, async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1).max(200) }).parse(req.body)
  const user = await db.user.findUnique({ where: { email: body.email.toLowerCase() } })
  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY)
  if (!user || !ok || user.status !== 'ACTIVE') throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password')
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + env.SESSION_DURATION_HOURS * 3_600_000)
  await db.authSession.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } })
  await db.authSession.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt } })
  res.cookie(COOKIE, token, { ...cookie, expires: expiresAt }).json({ ok: true })
})

auth.post('/logout', requireUser, async (req, res) => {
  await db.authSession.delete({ where: { id: req.user!.sessionId } })
  res.clearCookie(COOKIE, cookie).json({ ok: true })
})

auth.get('/me', requireUser, async (req, res) => {
  const { sessionId: _s, ...user } = req.user!
  const ms = await db.userLocationMembership.findMany({ where: { userId: user.id, status: 'ACTIVE', location: { status: 'ACTIVE' } }, include: { location: true, role: true }, orderBy: { createdAt: 'asc' } })
  const memberships = await Promise.all(ms.map(async (m) => {
    const ctx = await buildContext(user.id, m.locationId)
    const { id, name, slug, timezone, currencyCode, defaultLanguage, dateFormat } = m.location
    return { location: { id, name, slug, timezone, currencyCode, defaultLanguage, dateFormat }, role: { key: m.role.key, name: m.role.name }, permissions: [...ctx.perms], geoLabels: ctx.settings.geoLabels ?? {} }
  }))
  res.json({ data: { user, memberships } })
})

auth.post('/change-password', requireUser, async (req, res) => {
  const body = z.object({ currentPassword: z.string(), newPassword: password }).parse(req.body)
  const user = await db.user.findUniqueOrThrow({ where: { id: req.user!.id } })
  if (!(await bcrypt.compare(body.currentPassword, user.passwordHash))) throw badRequest('Current password is incorrect')
  if (body.currentPassword === body.newPassword) throw badRequest('Choose a different password')
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword), mustChangePassword: false } })
    await tx.authSession.deleteMany({ where: { userId: user.id, id: { not: req.user!.sessionId } } })
    await audit(tx, { locationId: null, userId: user.id, entity: 'users', recordId: user.id, action: 'PASSWORD_CHANGE' })
  })
  res.json({ ok: true })
})
