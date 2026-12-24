import { Router } from 'express'
import { z } from 'zod'
import { db, table } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { notFound } from '../../utils/errors.js'
import { can, need } from '../auth/context.js'
import { visible, withLabels } from '../common/service.js'
import { byKey } from '../common/registry.js'
import { resourceFor, review, type Action } from './workflow.js'

export const reviews = Router()
const STATUSES = ['PENDING', 'IN_REVIEW', 'VERIFIED', 'APPROVED', 'REJECTED', 'CORRECTION_REQUIRED', 'FLAGGED', 'RESOLVED'] as const

reviews.get('/reviews', can('reviews.read'), async (req, res) => {
  const ctx = req.ctx!
  const q = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), status: z.enum([...STATUSES, 'OPEN']).default('OPEN'), recordType: z.string().optional() }).parse(req.query)
  const where = { locationId: ctx.locationId, status: q.status === 'OPEN' ? { in: ['PENDING', 'IN_REVIEW', 'VERIFIED', 'FLAGGED'] as any } : q.status, ...(q.recordType ? { recordType: q.recordType } : {}) }
  let rows = await db.submissionReview.findMany({ where, orderBy: { createdAt: 'asc' } })
  // Drop rows the caller cannot see before paginating.
  const records = new Map<string, any>()
  for (const type of new Set(rows.map((r) => r.recordType))) {
    const r = byKey.get(type.replace(/_/g, '-'))
    if (!r || !ctx.perms.has(`${r.perm}.read`)) continue
    const found = await table(db, r.model).findMany({ where: visible(r, ctx, [{ id: { in: rows.filter((x) => x.recordType === type).map((x) => x.recordId) } }]), include: r.include })
    for (const row of await withLabels(r, ctx, found)) records.set(row.id, row)
  }
  rows = rows.filter((r) => records.has(r.recordId))
  const total = rows.length
  rows = rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize)
  const people = await db.user.findMany({ where: { id: { in: rows.flatMap((r) => [r.submittedById, r.reviewerId ?? r.submittedById]) } }, select: { id: true, name: true } })
  const name = (id: string | null) => people.find((p) => p.id === id)?.name ?? null
  const location = await db.location.findUniqueOrThrow({ where: { id: ctx.locationId } })
  const days: number | undefined = ctx.settings.submissionDeadlineDays
  res.json({ data: rows.map((r) => {
    const record = records.get(r.recordId)
    const due = days ? new Date(new Date(record.createdAt).getTime() + days * 86_400_000) : null
    return { ...r, record, location: location.name, submittedBy: name(r.submittedById), reviewer: name(r.reviewerId), late: due ? r.createdAt > due : false }
  }), meta: { page: q.page, pageSize: q.pageSize, total } })
})

for (const action of ['claim', 'verify', 'approve', 'request-correction', 'reject'] as Action[]) {
  reviews.post(`/reviews/:id/${action}`, async (req, res) => {
    const { comment } = z.object({ comment: z.string().max(1000).optional() }).parse(req.body ?? {})
    await review(req.ctx!, z.string().uuid().parse(req.params.id), action, comment)
    res.json({ ok: true })
  })
}
reviews.post('/reviews/:id/resolve', async (req, res) => {
  const ctx = req.ctx!
  need(ctx, 'records.correct')
  const rv = await db.submissionReview.findFirst({ where: { id: z.string().uuid().parse(req.params.id), locationId: ctx.locationId, status: 'FLAGGED' } })
  if (!rv) throw notFound()
  resourceFor(rv.recordType)
  await db.$transaction(async (tx) => {
    await tx.submissionReview.update({ where: { id: rv.id }, data: { status: 'RESOLVED', reviewerId: ctx.userId, reviewedAt: new Date() } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: rv.recordType, recordId: rv.recordId, action: 'FLAG_RESOLVED' })
  })
  res.json({ ok: true })
})
