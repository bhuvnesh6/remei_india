import { Router } from 'express'
import { db, table } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { notFound } from '../../utils/errors.js'
import { can, need } from '../auth/context.js'
import { byKey, RESOURCES } from '../common/registry.js'
import { listRecords, listWhere, withLabels } from '../common/service.js'

export const reports = Router()
reports.get('/reports', can('reports.read'), (req, res) => {
  res.json({ data: RESOURCES.filter((r) => req.ctx!.perms.has(`${r.perm}.read`) && r.key !== 'bank-accounts').map((r) => ({ key: r.key, title: r.title })) })
})

const cell = (v: unknown) => {
  let s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}` // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`
}

reports.get('/reports/:resource', can('reports.read'), async (req, res) => {
  const ctx = req.ctx!
  const r = byKey.get(String(req.params.resource))
  if (!r || r.key === 'bank-accounts') throw notFound('No such report')
  if (req.query.format !== 'csv') { res.json(await listRecords(r, ctx, req.query)); return }
  need(ctx, 'reports.export'); need(ctx, `${r.perm}.read`)
  const fields = r.fields.filter((f) => f.type !== 'secret')
  const where = await listWhere(r, ctx, req.query)
  const lines = [[...fields.map((f) => f.label), ...(r.workflow ? ['Record status'] : []), 'Created at'].map(cell).join(',')]
  for (let skip = 0; ; skip += 1000) {
    const batch = await table(db, r.model).findMany({ where, include: r.include, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], skip, take: 1000 })
    for (const row of await withLabels(r, ctx, batch))
      lines.push([...fields.map((f) => (f.type === 'ref' ? row[`${f.name.replace(/Id$/, '')}Label`] : row[f.name])), ...(r.workflow ? [row.status] : []), row.createdAt].map(cell).join(','))
    if (batch.length < 1000) break
  }
  await audit(db, { locationId: ctx.locationId, userId: ctx.userId, entity: r.key.replace(/-/g, '_'), action: 'EXPORT', newValue: { rows: lines.length - 1, filters: req.query } })
  res.type('text/csv').attachment(`${r.key}.csv`).send('\uFEFF' + lines.join('\r\n'))
})
