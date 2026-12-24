import { db, table, type Tx } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { badRequest, conflict, forbidden, notFound } from '../../utils/errors.js'
import { need, type Ctx } from '../auth/context.js'
import { byKey, RESOURCES } from '../common/registry.js'
import { entity, findVisible, history } from '../common/service.js'
import type { Resource } from '../common/types.js'

export const resourceFor = (recordType: string) => {
  const r = byKey.get(recordType.replace(/_/g, '-'))
  if (!r) throw notFound()
  return r
}
const OPEN = ['PENDING', 'IN_REVIEW', 'VERIFIED'] as const

async function move(tx: Tx, r: Resource, ctx: Ctx, row: any, to: string, data: object, action: string, reason?: string) {
  const done = await table(tx, r.model).updateMany({ where: { id: row.id, locationId: ctx.locationId, status: row.status, version: row.version }, data: { ...data, status: to, version: { increment: 1 } } })
  if (!done.count) throw conflict('This record was changed by someone else. Reload and try again.')
  await history(tx, ctx, r, row.id, row.status, to, reason)
  await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: entity(r), recordId: row.id, action, oldValue: { status: row.status }, newValue: { status: to }, reason })
}

export async function submit(r: Resource, ctx: Ctx, id: string) {
  if (!r.workflow) throw badRequest('This record type has no review workflow')
  need(ctx, `${r.perm}.submit`)
  await db.$transaction(async (tx) => {
    const row = await findVisible(tx, r, ctx, id)
    if (!['DRAFT', 'CORRECTION_REQUIRED', 'REJECTED'].includes(row.status)) throw conflict(`A ${row.status} record cannot be submitted`)
    await move(tx, r, ctx, row, 'SUBMITTED', { submittedById: ctx.userId, submittedAt: new Date() }, 'SUBMIT')
    await tx.submissionReview.create({ data: { locationId: ctx.locationId, recordType: entity(r), recordId: id, submittedById: ctx.userId } })
  })
}

export type Action = 'claim' | 'verify' | 'approve' | 'request-correction' | 'reject'

export async function review(ctx: Ctx, reviewId: string, action: Action, comment?: string) {
  await db.$transaction(async (tx) => {
    const rv = await tx.submissionReview.findFirst({ where: { id: reviewId, locationId: ctx.locationId, status: { in: [...OPEN] } } })
    if (!rv) throw notFound('No open review with that id')
    const r = resourceFor(rv.recordType)
    need(ctx, `${r.perm}.read`)
    const row = await findVisible(tx, r, ctx, rv.recordId)

    const perm = action === 'approve' ? 'reviews.approve' : action === 'verify' || action === 'claim' ? 'reviews.verify' : 'reviews.reject'
    need(ctx, perm)
    if (r.key === 'bank-accounts' && action === 'approve') need(ctx, 'bank_accounts.approve')

    // Maker-checker: anyone who created, edited or submitted the record cannot review it.
    const contributed = await tx.auditLog.count({ where: { locationId: ctx.locationId, recordId: rv.recordId, userId: ctx.userId, action: { in: ['CREATE', 'UPDATE', 'SUBMIT'] } } })
    if (contributed || row.createdById === ctx.userId || row.submittedById === ctx.userId) throw forbidden('You cannot review a record you entered or edited')

    const allowed: Record<Action, string[]> = {
      claim: ['SUBMITTED'], verify: ['SUBMITTED', 'UNDER_REVIEW'], approve: ['VERIFIED'],
      'request-correction': ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED'], reject: ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED'],
    }
    if (!allowed[action].includes(row.status)) throw conflict(`Cannot ${action.replace('-', ' ')} a ${row.status} record`)
    if ((action === 'request-correction' || action === 'reject') && !comment?.trim()) throw badRequest('A reason is required')
    if (action === 'approve' && row.verifiedById === ctx.userId) throw forbidden('A different person must approve a record you verified')

    const now = new Date()
    const step = {
      claim: ['UNDER_REVIEW', 'IN_REVIEW', {}, 'CLAIM'],
      verify: ['VERIFIED', 'VERIFIED', { verifiedById: ctx.userId, verifiedAt: now, lockedAt: now }, 'VERIFY'],
      approve: ['APPROVED', 'APPROVED', { approvedById: ctx.userId, approvedAt: now, lockedAt: now }, 'APPROVE'],
      'request-correction': ['CORRECTION_REQUIRED', 'CORRECTION_REQUIRED', { lockedAt: null, verifiedById: null, verifiedAt: null }, 'REQUEST_CORRECTION'],
      reject: ['REJECTED', 'REJECTED', { lockedAt: null, verifiedById: null, verifiedAt: null }, 'REJECT'],
    }[action] as [string, any, object, string]
    await move(tx, r, ctx, row, step[0], step[2], r.key === 'bank-accounts' && action === 'approve' ? 'BANK_CHANGE_APPROVE' : step[3], comment)
    await tx.submissionReview.update({ where: { id: rv.id }, data: { status: step[1], reviewerId: ctx.userId, comment: comment ?? rv.comment, reviewedAt: now } })
  })
}

export async function unlock(r: Resource, ctx: Ctx, id: string, reason?: string) {
  need(ctx, 'records.unlock')
  if (!r.workflow) throw badRequest('This record type cannot be unlocked')
  if (!reason?.trim()) throw badRequest('A reason is required to unlock a record')
  await db.$transaction(async (tx) => {
    const row = await findVisible(tx, r, ctx, id)
    if (!row.lockedAt) throw conflict('This record is not locked')
    await tx.submissionReview.updateMany({ where: { locationId: ctx.locationId, recordId: id, status: { in: [...OPEN] } }, data: { status: 'CORRECTION_REQUIRED', comment: reason, reviewerId: ctx.userId, reviewedAt: new Date() } })
    await move(tx, r, ctx, row, 'CORRECTION_REQUIRED', { lockedAt: null, verifiedById: null, verifiedAt: null, approvedById: null, approvedAt: null }, 'UNLOCK', reason)
  })
}

/** View-only roles send corrections to MIS without editing the record. */
export async function flag(r: Resource, ctx: Ctx, id: string, comment?: string) {
  need(ctx, 'records.flag'); need(ctx, `${r.perm}.read`)
  if (!comment?.trim()) throw badRequest('Describe what needs correcting')
  await db.$transaction(async (tx) => {
    await findVisible(tx, r, ctx, id)
    await tx.submissionReview.create({ data: { locationId: ctx.locationId, recordType: entity(r), recordId: id, submittedById: ctx.userId, status: 'FLAGGED', comment } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: entity(r), recordId: id, action: 'FLAG', reason: comment })
  })
}

export async function approveSeason(ctx: Ctx, id: string) {
  need(ctx, 'seasons.approve')
  await db.$transaction(async (tx) => {
    const s = await tx.cropSeason.findFirst({ where: { id, locationId: ctx.locationId } })
    if (!s) throw notFound()
    if (s.approvedAt) throw conflict('Season is already approved')
    const own = await tx.auditLog.count({ where: { recordId: id, userId: ctx.userId, action: { in: ['CREATE', 'UPDATE'] } } })
    if (own) throw forbidden('A different Admin or manager entry is required: you cannot approve your own entry')
    await tx.cropSeason.update({ where: { id }, data: { approvedById: ctx.userId, approvedAt: new Date() } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'crop_seasons', recordId: id, action: 'APPROVE' })
  })
}

/** Closing a season locks every record that belongs to it. */
export async function closeSeason(ctx: Ctx, id: string, reason?: string) {
  need(ctx, 'seasons.approve')
  await db.$transaction(async (tx) => {
    const s = await tx.cropSeason.findFirst({ where: { id, locationId: ctx.locationId } })
    if (!s) throw notFound()
    if (s.closedAt) throw conflict('Season is already closed')
    const now = new Date()
    await tx.cropSeason.update({ where: { id }, data: { closedAt: now } })
    const where = (r: Resource) => ({ locationId: ctx.locationId, lockedAt: null, ...(r.key === 'plot-seasons' ? { cropSeasonId: id } : { plotSeason: { cropSeasonId: id } }) })
    for (const r of RESOURCES.filter((x) => x.seasonOf)) {
      for (const row of await table(tx, r.model).findMany({ where: where(r) })) await move(tx, r, ctx, row, 'LOCKED', { lockedAt: now }, 'LOCK', reason ?? 'Season closed')
      const ids = (await table(tx, r.model).findMany({ where: { locationId: ctx.locationId, status: 'LOCKED' }, select: { id: true } })).map((x: any) => x.id)
      await tx.submissionReview.updateMany({ where: { recordId: { in: ids }, status: { in: [...OPEN] } }, data: { status: 'RESOLVED', comment: 'Season closed' } })
    }
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'crop_seasons', recordId: id, action: 'CLOSE', reason })
  }, { timeout: 120_000 })
}
