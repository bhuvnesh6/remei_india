import { Router } from 'express'
import { z } from 'zod'
import { db, type Tx } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { badRequest, conflict, forbidden, notFound } from '../../utils/errors.js'
import { can, need, type Ctx } from '../auth/context.js'
import { hashPassword, password } from '../auth/routes.js'

export const users = Router()
const uuid = z.string().uuid()

async function membership(ctx: Ctx, userId: string) {
  const m = await db.userLocationMembership.findFirst({ where: { locationId: ctx.locationId, userId: uuid.parse(userId) }, include: { user: true, role: true } })
  if (!m) throw notFound('User not found in this location')
  return m
}
const view = (m: any) => ({ id: m.user.id, name: m.user.name, email: m.user.email, status: m.status, accountStatus: m.user.status, roleKey: m.role.key, roleName: m.role.name, createdAt: m.createdAt })

export async function addMember(tx: Tx, locationId: string, actorId: string, body: { name: string; email: string; password?: string; roleKey: string }) {
  const role = await tx.role.findUnique({ where: { key: body.roleKey } })
  if (!role) throw badRequest('Unknown role')
  const email = body.email.toLowerCase()
  let user = await tx.user.findUnique({ where: { email } })
  if (!user) {
    if (!body.password) throw badRequest('A temporary password is required for a new user')
    user = await tx.user.create({ data: { name: body.name, email, passwordHash: await hashPassword(body.password), mustChangePassword: true, isPlatformAdmin: false } })
  }
  if (await tx.userLocationMembership.findUnique({ where: { userId_locationId: { userId: user.id, locationId } } })) throw conflict('This user already belongs to the location')
  await tx.userLocationMembership.create({ data: { userId: user.id, locationId, roleId: role.id } })
  await audit(tx, { locationId, userId: actorId, entity: 'users', recordId: user.id, action: 'USER_ADD', newValue: { email, roleKey: role.key } })
  return user.id
}
export const newUser = z.object({ name: z.string().trim().min(1).max(120), email: z.string().email(), password: password.optional(), roleKey: z.string() }).strict()

users.get('/users', can('users.read'), async (req, res) => {
  const q = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), q: z.string().optional(), roleKey: z.string().optional(), status: z.enum(['ACTIVE', 'INACTIVE', '']).optional() }).parse(req.query)
  const where: any = { locationId: req.ctx!.locationId, ...(q.status ? { status: q.status } : {}), ...(q.roleKey ? { role: { key: q.roleKey } } : {}),
    ...(q.q ? { user: { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { email: { contains: q.q, mode: 'insensitive' } }] } } : {}) }
  const [rows, total] = await Promise.all([
    db.userLocationMembership.findMany({ where, include: { user: true, role: true }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    db.userLocationMembership.count({ where }),
  ])
  res.json({ data: rows.map(view), meta: { page: q.page, pageSize: q.pageSize, total } })
})

users.post('/users', can('users.create'), async (req, res) => {
  const body = newUser.parse(req.body)
  const id = await db.$transaction((tx) => addMember(tx, req.ctx!.locationId, req.ctx!.userId, body))
  res.status(201).json({ data: view(await membership(req.ctx!, id)) })
})

users.get('/users/:id', can('users.read'), async (req, res) => {
  const ctx = req.ctx!
  const m = await membership(ctx, String(req.params.id))
  const where = { locationId: ctx.locationId, userId: m.userId }
  const [geo, farmers, activity] = await Promise.all([
    db.userGeoAssignment.findMany({ where, include: { zone: true, growerGroup: true, village: true } }),
    db.farmerAssignment.findMany({ where, include: { farmer: { select: { id: true, name: true, farmerCode: true } } } }),
    ctx.perms.has('audit_logs.read') ? db.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 }) : [],
  ])
  res.json({ data: { ...view(m), geo, farmers, activity } })
})

users.patch('/users/:id', can('users.update'), async (req, res) => {
  const ctx = req.ctx!
  const body = z.object({ name: z.string().trim().min(1).max(120).optional(), roleKey: z.string().optional(), status: z.enum(['ACTIVE', 'INACTIVE']).optional() }).strict().parse(req.body)
  const m = await membership(ctx, String(req.params.id))
  if (m.userId === ctx.userId && (body.roleKey || body.status)) throw forbidden('You cannot change your own role or status')
  if (body.status) need(ctx, 'users.deactivate')
  await db.$transaction(async (tx) => {
    const role = body.roleKey ? await tx.role.findUnique({ where: { key: body.roleKey } }) : null
    if (body.roleKey && !role) throw badRequest('Unknown role')
    if (body.name && body.name !== m.user.name) {
      const elsewhere = await tx.userLocationMembership.count({ where: { userId: m.userId, locationId: { not: ctx.locationId } } })
      if ((elsewhere || m.user.isPlatformAdmin) && !req.user!.isPlatformAdmin) throw forbidden('This account is shared with other locations; ask a platform administrator')
      await tx.user.update({ where: { id: m.userId }, data: { name: body.name } })
    }
    await tx.userLocationMembership.update({ where: { id: m.id }, data: { roleId: role?.id, status: body.status } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'users', recordId: m.userId, action: body.status === 'INACTIVE' ? 'USER_DEACTIVATE' : role ? 'ROLE_CHANGE' : 'USER_UPDATE',
      oldValue: { roleKey: m.role.key, status: m.status, name: m.user.name }, newValue: body })
  })
  res.json({ data: view(await membership(ctx, m.userId)) })
})

users.post('/users/:id/reset-password', can('users.update'), async (req, res) => {
  const ctx = req.ctx!
  const body = z.object({ password }).strict().parse(req.body)
  const m = await membership(ctx, String(req.params.id))
  const elsewhere = await db.userLocationMembership.count({ where: { userId: m.userId, locationId: { not: ctx.locationId } } })
  // Resetting a shared account would hand one location's admin access to another location.
  if ((elsewhere || m.user.isPlatformAdmin) && !req.user!.isPlatformAdmin) throw forbidden('This account is shared with other locations; ask a platform administrator')
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: m.userId }, data: { passwordHash: await hashPassword(body.password), mustChangePassword: true } })
    await tx.authSession.deleteMany({ where: { userId: m.userId } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'users', recordId: m.userId, action: 'PASSWORD_RESET' })
  })
  res.json({ ok: true })
})

users.put('/users/:id/assignments', can('users.update'), async (req, res) => {
  const ctx = req.ctx!
  const list = z.array(uuid).max(500).default([])
  const body = z.object({ zoneIds: list, growerGroupIds: list, villageIds: list, farmerIds: list }).strict().parse(req.body)
  const m = await membership(ctx, String(req.params.id))
  if (m.userId === ctx.userId) throw forbidden('You cannot change your own assignments')
  await db.$transaction(async (tx) => {
    const where = { locationId: ctx.locationId, userId: m.userId }
    const check = async (model: any, ids: string[]) => { if (ids.length && (await model.count({ where: { id: { in: ids }, locationId: ctx.locationId } })) !== new Set(ids).size) throw badRequest('An assignment does not belong to this location') }
    await check(tx.zone, body.zoneIds); await check(tx.growerGroup, body.growerGroupIds); await check(tx.village, body.villageIds); await check(tx.farmer, body.farmerIds)
    const oldGeo = await tx.userGeoAssignment.findMany({ where }), oldFarmers = await tx.farmerAssignment.findMany({ where })
    await tx.userGeoAssignment.deleteMany({ where }); await tx.farmerAssignment.deleteMany({ where })
    await tx.userGeoAssignment.createMany({ data: [...body.zoneIds.map((zoneId) => ({ ...where, zoneId })), ...body.growerGroupIds.map((growerGroupId) => ({ ...where, growerGroupId })), ...body.villageIds.map((villageId) => ({ ...where, villageId }))] })
    await tx.farmerAssignment.createMany({ data: [...new Set(body.farmerIds)].map((farmerId) => ({ ...where, farmerId, assignedAt: new Date() })) })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'users', recordId: m.userId, action: 'ASSIGNMENT_CHANGE',
      oldValue: { geo: oldGeo.map((g) => g.zoneId ?? g.growerGroupId ?? g.villageId), farmers: oldFarmers.map((f) => f.farmerId) }, newValue: body })
  })
  res.json({ ok: true })
})
