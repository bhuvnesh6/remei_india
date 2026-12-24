import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { decrypt } from '../../utils/crypto.js'
import { audit } from '../../services/audit.js'
import { can, need } from '../auth/context.js'
import { RESOURCES } from './registry.js'
import { createRecord, deleteDraft, findVisible, listRecords, updateRecord, withLabels } from './service.js'
import { approveSeason, closeSeason, flag, submit, unlock } from '../reviews/workflow.js'

export const reason = (b: unknown) => z.object({ reason: z.string().max(1000).optional() }).parse(b ?? {}).reason

export const records = Router()
for (const r of RESOURCES) {
  const base = `/${r.key}`
  records.get(base, async (req, res) => { res.json(await listRecords(r, req.ctx!, req.query)) })
  records.post(base, async (req, res) => {
    const row = await db.$transaction((tx) => createRecord(tx, r, req.ctx!, req.body))
    res.status(201).json({ data: (await withLabels(r, req.ctx!, [row]))[0] })
  })
  records.get(`${base}/:id`, can(`${r.perm}.read`), async (req, res) => {
    const row = await findVisible(db, r, req.ctx!, String(req.params.id))
    const hist = r.workflow ? await db.recordStatusHistory.findMany({ where: { locationId: req.ctx!.locationId, recordId: row.id }, orderBy: { createdAt: 'asc' } }) : []
    const users = await db.user.findMany({ where: { id: { in: hist.map((h) => h.changedById) } }, select: { id: true, name: true } })
    res.json({ data: (await withLabels(r, req.ctx!, [row]))[0], history: hist.map((h) => ({ ...h, changedBy: users.find((u) => u.id === h.changedById)?.name })) })
  })
  records.patch(`${base}/:id`, async (req, res) => {
    const { reason, version, ...data } = req.body ?? {}
    const meta = z.object({ reason: z.string().max(1000).optional(), version: z.number().int().optional() }).parse({ reason, version })
    const row = await db.$transaction((tx) => updateRecord(tx, r, req.ctx!, String(req.params.id), data, meta))
    res.json({ data: (await withLabels(r, req.ctx!, [row]))[0] })
  })
  records.delete(`${base}/:id`, async (req, res) => { await deleteDraft(r, req.ctx!, String(req.params.id)); res.status(204).end() })
  if (r.workflow) {
    records.post(`${base}/:id/submit`, async (req, res) => { await submit(r, req.ctx!, String(req.params.id)); res.json({ ok: true }) })
    records.post(`${base}/:id/unlock`, async (req, res) => { await unlock(r, req.ctx!, String(req.params.id), reason(req.body)); res.json({ ok: true }) })
    records.post(`${base}/:id/flag`, async (req, res) => { await flag(r, req.ctx!, String(req.params.id), reason(req.body)); res.json({ ok: true }) })
  }
}
records.post('/crop-seasons/:id/approve', async (req, res) => { await approveSeason(req.ctx!, z.string().uuid().parse(req.params.id)); res.json({ ok: true }) })
records.post('/crop-seasons/:id/close', async (req, res) => { await closeSeason(req.ctx!, z.string().uuid().parse(req.params.id), reason(req.body)); res.json({ ok: true }) })

// Full values are only returned on an explicit, audited request.
for (const [key, field, perm] of [['bank-accounts', 'accountNumber', 'bank_accounts.reveal'], ['farmers', 'idNumber', 'bank_accounts.reveal']] as const) {
  records.post(`/${key}/:id/reveal`, async (req, res) => {
    const r = RESOURCES.find((x) => x.key === key)!
    need(req.ctx!, perm); need(req.ctx!, `${r.perm}.read`)
    const row = await findVisible(db, r, req.ctx!, String(req.params.id))
    await audit(db, { locationId: req.ctx!.locationId, userId: req.ctx!.userId, entity: key.replace('-', '_'), recordId: row.id, action: 'REVEAL_SENSITIVE' })
    res.json({ data: row[`${field}Encrypted`] ? decrypt(row[`${field}Encrypted`]) : null })
  })
}
