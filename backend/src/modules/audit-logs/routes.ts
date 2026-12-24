import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { can } from '../auth/context.js'

export const auditLogs = Router()
auditLogs.get('/audit-logs', can('audit_logs.read'), async (req, res) => {
  const q = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(30),
    entity: z.string().optional(), action: z.string().optional(), userId: z.string().uuid().optional(), recordId: z.string().uuid().optional(), from: z.string().date().optional(), to: z.string().date().optional() }).strict().parse(req.query)
  const { page, pageSize, from, to, ...rest } = q
  const where = { ...rest, locationId: req.ctx!.locationId, ...(from || to ? { createdAt: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999Z`) : undefined } } : {}) }
  const [rows, total] = await Promise.all([db.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), db.auditLog.count({ where })])
  const users = await db.user.findMany({ where: { id: { in: rows.flatMap((r) => r.userId ?? []) } }, select: { id: true, name: true } })
  res.json({ data: rows.map((r) => ({ ...r, userName: users.find((u) => u.id === r.userId)?.name ?? null })), meta: { page, pageSize, total } })
})
