import { Router } from 'express'
import { RESOURCES } from './registry.js'

export const meta = Router()
/** Form and table definitions for the resources this user may read. */
meta.get('/meta', (req, res) => {
  const ctx = req.ctx!
  res.json({ data: RESOURCES.filter((r) => ctx.perms.has(`${r.perm}.read`)).map((r) => ({
    key: r.key, title: ctx.settings.geoLabels?.[r.key] ?? r.title, singular: r.singular, workflow: !!r.workflow, fields: r.fields, hasDate: !!r.dateField,
    filters: Object.keys(r.filters ?? {}), children: r.children ?? [],
    can: { create: ctx.perms.has(`${r.perm}.create`), update: ctx.perms.has(`${r.perm}.update`), submit: !!r.workflow && ctx.perms.has(`${r.perm}.submit`) },
  })) })
})
/** Id/label pairs for select boxes, limited to the caller's location and scope. */
import { db, table } from '../../services/db.js'
import { notFound, forbidden } from '../../utils/errors.js'
import { byKey } from './registry.js'
import { listWhere } from './service.js'
meta.get('/lookup/:resource', async (req, res) => {
  const ctx = req.ctx!
  const q = typeof req.query.q === 'string' ? req.query.q : ''
  if (req.params.resource === 'users') {
    const rows = await db.user.findMany({ where: { status: 'ACTIVE', userLocationMemberships: { some: { locationId: ctx.locationId, status: 'ACTIVE' } }, name: { contains: q, mode: 'insensitive' } }, select: { id: true, name: true }, take: 200, orderBy: { name: 'asc' } })
    res.json({ data: rows.map((u) => ({ id: u.id, label: u.name })) }); return
  }
  const r = byKey.get(String(req.params.resource))
  if (!r) throw notFound()
  if (!ctx.perms.has(`${r.perm}.read`)) throw forbidden()
  const rows = await table(db, r.model).findMany({ where: await listWhere(r, ctx, { q }), include: r.include, take: 200, orderBy: { createdAt: 'desc' } })
  res.json({ data: rows.map((x: any) => ({ id: x.id, label: r.label(x) })) })
})
