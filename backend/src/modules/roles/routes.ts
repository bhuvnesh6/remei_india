import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { badRequest } from '../../utils/errors.js'
import { platformOnly, requireUser } from '../auth/context.js'
import { PERMISSIONS } from '../permissions/catalog.js'

export const roles = Router()
roles.get('/roles', requireUser, async (_req, res) => {
  const rows = await db.role.findMany({ include: { rolePermissions: { include: { permission: true } } }, orderBy: { name: 'asc' } })
  res.json({ data: rows.map((r) => ({ key: r.key, name: r.name, accessLevel: r.accessLevel, scope: r.scope, description: r.description, permissions: r.rolePermissions.map((p) => p.permission.key).sort() })) })
})
roles.get('/permissions', requireUser, (_req, res) => { res.json({ data: PERMISSIONS }) })
// Roles are shared by all locations, so only a platform administrator may change them.
roles.put('/roles/:key/permissions', requireUser, platformOnly, async (req, res) => {
  const { permissions } = z.object({ permissions: z.array(z.string()) }).strict().parse(req.body)
  const role = await db.role.findUniqueOrThrow({ where: { key: String(req.params.key) }, include: { rolePermissions: { include: { permission: true } } } })
  const found = await db.permission.findMany({ where: { key: { in: permissions } } })
  if (found.length !== new Set(permissions).size) throw badRequest('Unknown permission')
  await db.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: role.id } })
    await tx.rolePermission.createMany({ data: found.map((p) => ({ roleId: role.id, permissionId: p.id })) })
    await audit(tx, { locationId: null, userId: req.user!.id, entity: 'roles', recordId: role.id, action: 'ROLE_PERMISSIONS_CHANGE', oldValue: role.rolePermissions.map((p) => p.permission.key), newValue: permissions })
  })
  res.json({ ok: true })
})
