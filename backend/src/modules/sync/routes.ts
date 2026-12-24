import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { AppError } from '../../utils/errors.js'
import { can } from '../auth/context.js'
import { byKey } from '../common/registry.js'
import { createRecord, findVisible, updateRecord } from '../common/service.js'
import { submit } from '../reviews/workflow.js'
import { describeError } from '../../middleware/error.js'

const op = z.object({
  idempotencyKey: z.string().min(8).max(100), clientId: z.string().uuid(), resource: z.string(), operation: z.enum(['create', 'update']),
  data: z.record(z.string(), z.unknown()), baseVersion: z.number().int().optional(), reason: z.string().max(1000).optional(), submit: z.boolean().optional(),
}).strict()

export const sync = Router()
sync.post('/sync', can('sync.use'), async (req, res) => {
  const ctx = req.ctx!
  const { operations } = z.object({ operations: z.array(op).min(1).max(100) }).strict().parse(req.body)
  const results = []
  for (const o of operations) {
    const key = { locationId: ctx.locationId, userId: ctx.userId, idempotencyKey: o.idempotencyKey }
    const prior = await db.syncRecord.findUnique({ where: { locationId_userId_idempotencyKey: key } })
    const base = { idempotencyKey: o.idempotencyKey, clientId: o.clientId }
    if (prior?.status === 'APPLIED') { results.push({ ...base, status: 'APPLIED', recordId: prior.recordId, duplicate: true }); continue }
    const log = (status: string, recordId: string | null, error: string | null) => ({ clientId: o.clientId, resource: o.resource, status, recordId, error, syncedAt: new Date() })
    try {
      const r = byKey.get(o.resource)
      if (!r?.workflow) throw new AppError(400, 'BAD_REQUEST', 'This record type cannot be synchronized')
      const recordId = await db.$transaction(async (tx) => {
        const id = o.clientId
        if (o.operation === 'create') await createRecord(tx, r, ctx, o.data, o.clientId)
        else {
          const current = await findVisible(tx, r, ctx, o.clientId)
          // An older offline draft never overwrites a newer or verified server record.
          if (current.lockedAt || o.baseVersion !== current.version) throw new AppError(409, 'CONFLICT', 'The server record is newer or locked')
          await updateRecord(tx, r, ctx, o.clientId, o.data, { reason: o.reason, version: o.baseVersion })
        }
        await tx.syncRecord.upsert({ where: { locationId_userId_idempotencyKey: key }, create: { ...key, ...log('APPLIED', id, null) }, update: log('APPLIED', id, null) })
        return id
      })
      let submitError: string | undefined
      if (o.submit) await submit(r, ctx, recordId).catch((e) => { submitError = describeError(e).message })
      results.push({ ...base, status: 'APPLIED', recordId, submitError })
    } catch (e) {
      const err = describeError(e)
      if (err.status >= 500) throw e
      const status = err.status === 409 ? 'CONFLICT' : 'FAILED'
      await db.syncRecord.upsert({ where: { locationId_userId_idempotencyKey: key }, create: { ...key, ...log(status, null, err.message) }, update: log(status, null, err.message) })
      results.push({ ...base, status, error: err.message })
    }
  }
  res.json({ data: results })
})
sync.get('/sync', can('sync.use'), async (req, res) => {
  const ctx = req.ctx!
  const rows = await db.syncRecord.findMany({ where: { locationId: ctx.locationId, ...(ctx.perms.has('sync.review') ? {} : { userId: ctx.userId }) }, orderBy: { updatedAt: 'desc' }, take: 200, include: { user: { select: { name: true } } } })
  res.json({ data: rows })
})
