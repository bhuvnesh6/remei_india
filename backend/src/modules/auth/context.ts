import type { Request, RequestHandler } from 'express'
import { db } from '../../services/db.js'
import { sha256 } from '../../utils/crypto.js'
import { AppError, badRequest, forbidden } from '../../utils/errors.js'

export const COOKIE = 'remei_session'
export type Scope = { all: true; userId: string } | { all: false; userId: string; groupIds: string[]; villageIds: string[] }
export interface Ctx {
  userId: string; locationId: string; roleKey: string
  perms: Set<string>; scope: Scope; settings: Record<string, any>
}
declare global {
  namespace Express { interface Request { user?: { id: string; name: string; email: string; isPlatformAdmin: boolean; mustChangePassword: boolean; sessionId: string }; ctx?: Ctx } }
}

export const requireUser: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[COOKIE]
  const session = token ? await db.authSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } }) : null
  if (!session || session.expiresAt < new Date() || session.user.status !== 'ACTIVE') throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in')
  const { id, name, email, isPlatformAdmin, mustChangePassword } = session.user
  req.user = { id, name, email, isPlatformAdmin, mustChangePassword, sessionId: session.id }
  next()
}

export async function buildContext(userId: string, locationId: string): Promise<Ctx> {
  const m = await db.userLocationMembership.findUnique({
    where: { userId_locationId: { userId, locationId } },
    include: { location: true, role: { include: { rolePermissions: { include: { permission: true } } } } },
  })
  if (!m || m.status !== 'ACTIVE' || m.location.status !== 'ACTIVE') throw forbidden('You do not have access to this location')
  const settings = Object.fromEntries((await db.locationSetting.findMany({ where: { locationId } })).map((s) => [s.key, s.value as any]))
  const disabled: string[] = settings.disabledModules ?? []
  const perms = new Set(m.role.rolePermissions.map((p) => p.permission.key).filter((k) => !disabled.includes(k.split('.')[0])))
  let scope: Scope = { all: true, userId }
  if (m.role.scope === 'ASSIGNED') {
    const rows = await db.userGeoAssignment.findMany({ where: { userId, locationId } })
    const zoneIds = rows.flatMap((r) => r.zoneId ?? [])
    const zoneGroups = zoneIds.length ? await db.growerGroup.findMany({ where: { locationId, zoneId: { in: zoneIds } }, select: { id: true } }) : []
    scope = { all: false, userId, groupIds: [...rows.flatMap((r) => r.growerGroupId ?? []), ...zoneGroups.map((g) => g.id)], villageIds: rows.flatMap((r) => r.villageId ?? []) }
  }
  return { userId, locationId, roleKey: m.role.key, perms, scope, settings }
}

/** Every location-scoped request is checked against the caller's membership; the header alone grants nothing. */
export const requireLocation: RequestHandler = async (req, _res, next) => {
  if (req.user!.mustChangePassword) throw new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Change your password to continue')
  const id = req.get('x-location-id')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw badRequest('X-Location-Id header is required')
  req.ctx = await buildContext(req.user!.id, id)
  next()
}

export const need = (ctx: Ctx, perm: string) => { if (!ctx.perms.has(perm)) throw forbidden() }
export const can = (perm: string): RequestHandler => (req: Request, _res, next) => { need(req.ctx!, perm); next() }
export const platformOnly: RequestHandler = (req, _res, next) => { if (!req.user!.isPlatformAdmin) throw forbidden('Platform administrator access required'); next() }
