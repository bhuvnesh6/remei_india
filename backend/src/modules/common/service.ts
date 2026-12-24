import { z } from 'zod'
import { db, table, type Tx } from '../../services/db.js'
import { audit, clean } from '../../services/audit.js'
import { encrypt } from '../../utils/crypto.js'
import { badRequest, conflict, forbidden, notFound } from '../../utils/errors.js'
import { need, type Ctx } from '../auth/context.js'
import { byKey } from './registry.js'
import type { Field, Resource } from './types.js'

export const entity = (r: Resource) => r.key.replace(/-/g, '_')

export function visible(r: Resource, ctx: Ctx, extra: object[] = []) {
  return { locationId: ctx.locationId, AND: [...(!ctx.scope.all && r.scope ? [r.scope(ctx.scope)] : []), ...extra] }
}

const uuid = z.string().uuid()
function fieldSchema(f: Field): z.ZodTypeAny {
  switch (f.type) {
    case 'int': { let s = z.number().int(); if (f.min != null) s = s.min(f.min); if (f.max != null) s = s.max(f.max); return s }
    case 'decimal': { let s = z.number().finite().max(99_999_999_999); if (f.min != null) s = s.min(f.min); if (f.max != null) s = s.max(f.max); return s }
    case 'date': case 'datetime': return z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date').transform((v) => new Date(v))
    case 'enum': return z.enum(f.options as [string, ...string[]])
    case 'ref': return uuid
    case 'json': return z.record(z.string(), z.unknown())
    case 'bool': return z.boolean()
    case 'secret': return z.string().trim().min(4).max(40)
    default: return z.string().trim().min(f.required ? 1 : 0).max(f.type === 'text' ? 5000 : 200)
  }
}
export function inputSchema(r: Resource, partial: boolean) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const f of r.fields) {
    const s = fieldSchema(f)
    // status and bool columns are not nullable in the database
    const optional = f.type === 'bool' || f.name === 'status' ? s.optional() : f.required ? s : s.nullish()
    shape[f.name] = partial ? optional.optional() : optional
  }
  return z.object(shape).strict()
}

/** Removes ciphertext from API responses; only the last four characters are ever listed. */
export function present(row: any) {
  const out: any = {}
  for (const [k, v] of Object.entries(clean(row) ?? {})) if (!/Encrypted$/.test(k) && v !== '[redacted]') out[k] = v
  for (const k of Object.keys(row)) if (k.endsWith('Encrypted')) out[k.replace('Encrypted', 'Masked')] = row[k] ? `••••${row[k.replace('Encrypted', 'Last4')] ?? ''}` : null
  return out
}

async function assertRefs(tx: Tx, r: Resource, ctx: Ctx, data: any) {
  for (const f of r.fields) {
    const id = data[f.name]
    if (f.type !== 'ref' || !id) continue
    if (f.ref === 'users') {
      const m = await tx.userLocationMembership.findFirst({ where: { userId: id, locationId: ctx.locationId, status: 'ACTIVE' } })
      if (!m) throw badRequest(`${f.label}: user is not an active member of this location`)
      continue
    }
    const t = byKey.get(f.ref!)!
    const found = await table(tx, t.model).findFirst({ where: visible(t, ctx, [{ id }]), select: { id: true } })
    if (!found) throw badRequest(`${f.label}: record not found in your location or assigned area`)
  }
}

function toRow(r: Resource, data: any) {
  const row = { ...data }
  for (const f of r.fields) {
    if (f.type === 'secret' && f.name in row) {
      const v: string | null = row[f.name]; delete row[f.name]
      row[`${f.name}Encrypted`] = v ? encrypt(v) : null
      row[`${f.name}Last4`] = v ? v.slice(-4) : null
    }
    if (f.type === 'json' && row[f.name] === null) delete row[f.name]
  }
  return row
}

export async function findVisible(tx: Tx, r: Resource, ctx: Ctx, id: string) {
  if (!uuid.safeParse(id).success) throw notFound()
  const row = await table(tx, r.model).findFirst({ where: visible(r, ctx, [{ id }]), include: r.include })
  if (!row) throw notFound()
  return row
}

export async function history(tx: Tx, ctx: Ctx, r: Resource, recordId: string, fromStatus: string | null, toStatus: string, reason?: string) {
  await tx.recordStatusHistory.create({ data: { locationId: ctx.locationId, recordType: entity(r), recordId, fromStatus, toStatus, changedById: ctx.userId, reason } })
}

export async function createRecord(tx: Tx, r: Resource, ctx: Ctx, body: unknown, id?: string) {
  need(ctx, `${r.perm}.create`)
  const data: any = inputSchema(r, false).parse(body)
  for (const f of r.fields) if (f.defaultSelf && !data[f.name]) data[f.name] = ctx.userId
  await assertRefs(tx, r, ctx, data)
  await r.validate?.(tx, ctx, data)
  const seasonId = await r.seasonOf?.(tx, data)
  if (seasonId && (await tx.cropSeason.findUnique({ where: { id: seasonId } }))?.closedAt) throw conflict('This crop season is closed')
  const row = await table(tx, r.model).create({
    data: { ...toRow(r, data), ...(id ? { id } : {}), locationId: ctx.locationId, ...(r.workflow ? { createdById: ctx.userId, updatedById: ctx.userId } : {}) },
  })
  // The new row must fall inside the creator's own scope, otherwise the whole transaction is rolled back.
  if (!(await table(tx, r.model).findFirst({ where: visible(r, ctx, [{ id: row.id }]), select: { id: true } })))
    throw forbidden('This record is outside your assigned villages, groups or farmers')
  await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: entity(r), recordId: row.id, action: 'CREATE', newValue: present(row) })
  if (r.workflow) await history(tx, ctx, r, row.id, null, 'DRAFT')
  return row
}

export async function updateRecord(tx: Tx, r: Resource, ctx: Ctx, id: string, body: unknown, opts: { reason?: string; version?: number }) {
  const before = await findVisible(tx, r, ctx, id)
  const changes: any = inputSchema(r, true).parse(body)
  if (r.workflow) {
    if (before.lockedAt) throw conflict('This record is verified or locked. An Admin must unlock it first.')
    const inReview = ['SUBMITTED', 'UNDER_REVIEW'].includes(before.status)
    if (inReview) need(ctx, 'records.correct'); else need(ctx, `${r.perm}.update`)
    if (ctx.perms.has('records.correct') && (inReview || before.createdById !== ctx.userId) && !opts.reason?.trim()) throw badRequest('A reason is required to correct this record')
  } else {
    need(ctx, `${r.perm}.update`)
    if (r.key === 'crop-seasons' && before.approvedAt && !ctx.perms.has('seasons.approve')) throw forbidden('Only an Admin can change an approved season')
    if (r.key === 'crop-seasons' && before.closedAt) throw conflict('This season is closed')
  }
  if (opts.version != null && r.workflow && before.version !== opts.version) throw conflict('This record was changed by someone else. Reload and try again.')
  const merged: any = {}
  for (const f of r.fields) if (f.type !== 'secret') merged[f.name] = f.name in changes ? changes[f.name] : before[f.name]
  await assertRefs(tx, r, ctx, changes)
  await r.validate?.(tx, ctx, merged, id)
  if (r.seasonOf) {
    const target = await r.seasonOf(tx, merged)
    if (target && target !== (await r.seasonOf(tx, before)) && (await tx.cropSeason.findUnique({ where: { id: target } }))?.closedAt) throw conflict('That crop season is closed')
  }
  const data = { ...toRow(r, changes), ...(r.workflow ? { updatedById: ctx.userId, version: { increment: 1 } } : {}) }
  const done = await table(tx, r.model).updateMany({ where: { id, locationId: ctx.locationId, ...(r.workflow ? { version: before.version, lockedAt: null } : {}) }, data })
  if (!done.count) throw conflict('This record was changed by someone else. Reload and try again.')
  if (!(await table(tx, r.model).findFirst({ where: visible(r, ctx, [{ id }]), select: { id: true } }))) throw forbidden('That change would move the record outside your assigned area')
  const after = await table(tx, r.model).findUnique({ where: { id } })
  const touched = Object.keys(toRow(r, changes))
  const pick = (row: any) => Object.fromEntries(touched.map((k) => [k, row[k]]))
  await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: entity(r), recordId: id, action: 'UPDATE', oldValue: pick(before), newValue: pick(after), reason: opts.reason })
  return after
}

export async function deleteDraft(r: Resource, ctx: Ctx, id: string) {
  need(ctx, `${r.perm}.update`)
  if (!r.workflow) throw conflict('Master records are deactivated, not deleted')
  await db.$transaction(async (tx) => {
    const row = await findVisible(tx, r, ctx, id)
    if (row.status !== 'DRAFT' || (row.createdById !== ctx.userId && !ctx.perms.has('records.correct'))) throw conflict('Only your own drafts can be deleted')
    if (await tx.submissionReview.count({ where: { recordId: id } })) throw conflict('Records with review history cannot be deleted')
    await table(tx, r.model).delete({ where: { id } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: entity(r), recordId: id, action: 'DELETE', oldValue: present(row) })
  })
}

export async function listWhere(r: Resource, ctx: Ctx, q: Record<string, unknown>) {
  const and: object[] = []
  for (const [k, raw] of Object.entries(q)) {
    const v = typeof raw === 'string' ? raw.trim() : ''
    if (!v || ['page', 'pageSize', 'sort', 'q', 'from', 'to', 'format'].includes(k)) continue
    const field = r.fields.find((f) => f.name === k)
    if (k === 'status') {
      const allowed = r.workflow ? ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'VERIFIED', 'APPROVED', 'REJECTED', 'LOCKED'] : ['ACTIVE', 'INACTIVE']
      if (!allowed.includes(v)) throw badRequest('Unknown status')
      and.push({ status: v })
    } else if (r.filters?.[k]) and.push(r.filters[k](uuid.parse(v)))
    else if (field?.type === 'ref') and.push({ [k]: uuid.parse(v) })
    else if (field?.type === 'enum') and.push({ [k]: z.enum(field.options as [string, ...string[]]).parse(v) })
    else throw badRequest(`Unknown filter: ${k}`)
  }
  const term = typeof q.q === 'string' ? q.q.trim() : ''
  const searchable = r.fields.filter((f) => f.search)
  if (term) and.push({ OR: searchable.length ? searchable.map((f) => ({ [f.name]: { contains: term, mode: 'insensitive' } })) : [{ id: uuid.safeParse(term).success ? term : '00000000-0000-0000-0000-000000000000' }] })
  const col = r.dateField ?? 'createdAt'
  const day = (v: unknown, end: boolean) => (typeof v === 'string' && v ? new Date(z.string().date().parse(v) + (end ? 'T23:59:59.999Z' : 'T00:00:00Z')) : undefined)
  const gte = day(q.from, false), lte = day(q.to, true)
  if (gte || lte) and.push({ [col]: { gte, lte } })
  return visible(r, ctx, and)
}

/** Resolves foreign keys to readable labels, honouring the caller's scope. */
export async function withLabels(r: Resource, ctx: Ctx, rows: any[]) {
  const labels: Record<string, string> = {}
  for (const f of r.fields.filter((x) => x.type === 'ref')) {
    const ids = [...new Set(rows.map((x) => x[f.name]).filter(Boolean))] as string[]
    if (!ids.length) continue
    if (f.ref === 'users') {
      for (const u of await db.user.findMany({ where: { id: { in: ids }, userLocationMemberships: { some: { locationId: ctx.locationId } } } })) labels[u.id] = u.name
    } else {
      const t = byKey.get(f.ref!)!
      for (const x of await table(db, t.model).findMany({ where: visible(t, ctx, [{ id: { in: ids } }]), include: t.include })) labels[x.id] = t.label(x)
    }
  }
  return rows.map((row) => {
    const out = present(row)
    for (const f of r.fields) if (f.type === 'ref' && out[f.name]) out[`${f.name.replace(/Id$/, '')}Label`] = labels[out[f.name]] ?? 'Restricted'
    for (const k of Object.keys(out)) if (out[k] && typeof out[k] === 'object' && r.include && k in r.include) delete out[k]
    out._label = r.label(row)
    return out
  })
}

export async function listRecords(r: Resource, ctx: Ctx, q: Record<string, unknown>) {
  need(ctx, `${r.perm}.read`)
  const page = z.coerce.number().int().min(1).default(1).parse(q.page)
  const pageSize = z.coerce.number().int().min(1).max(100).default(20).parse(q.pageSize)
  const [field, dir] = String(q.sort ?? 'createdAt:desc').split(':')
  if (field !== 'createdAt' && !r.fields.some((f) => f.name === field && f.type !== 'secret' && f.type !== 'json')) throw badRequest('Unsupported sort field')
  const where = await listWhere(r, ctx, q)
  const [rows, total] = await Promise.all([
    table(db, r.model).findMany({ where, include: r.include, orderBy: [{ [field]: dir === 'asc' ? 'asc' : 'desc' }, { id: 'asc' }], skip: (page - 1) * pageSize, take: pageSize }),
    table(db, r.model).count({ where }),
  ])
  return { data: await withLabels(r, ctx, rows), meta: { page, pageSize, total } }
}
