import { Router } from 'express'
import { z } from 'zod'
import { db, table } from '../../services/db.js'
import { can } from '../auth/context.js'
import { byKey, RESOURCES } from '../common/registry.js'
import { visible } from '../common/service.js'

export const dashboard = Router()
const day = z.string().date().optional().or(z.literal(''))

dashboard.get('/dashboard/summary', can('dashboard.read'), async (req, res) => {
  const ctx = req.ctx!
  const q = z.object({ zoneId: z.string().uuid().optional().or(z.literal('')), seasonId: z.string().uuid().optional().or(z.literal('')), from: day, to: day }).parse(req.query)
  const created = q.from || q.to ? { createdAt: { gte: q.from ? new Date(`${q.from}T00:00:00Z`) : undefined, lte: q.to ? new Date(`${q.to}T23:59:59.999Z`) : undefined } } : null

  // Scope and filters for one resource; null when the caller may not read it.
  const where = (key: string, extra: object[] = []) => {
    const r = byKey.get(key)!
    if (!ctx.perms.has(`${r.perm}.read`)) return null
    const f = [...extra]
    if (q.zoneId && r.filters?.zoneId) f.push(r.filters.zoneId(q.zoneId))
    if (q.zoneId && key === 'plots') f.push({ farm: { farmOwnerships: { some: { farmer: { growerGroup: { zoneId: q.zoneId } } } } } })
    if (q.seasonId && r.filters?.seasonId) f.push(r.filters.seasonId(q.seasonId))
    if (created && r.workflow) f.push(created)
    return visible(r, ctx, f)
  }
  const count = async (key: string, extra: object[] = []) => { const w = where(key, extra); return w ? (table(db, byKey.get(key)!.model).count({ where: w }) as Promise<number>) : null }
  const rows = async (key: string, args: object) => { const w = where(key); return w ? ((await table(db, byKey.get(key)!.model).findMany({ where: w, ...args })) as any[]) : [] }

  const [farmers, activeFarmers, farms, plots, growerGroups, villages, zones, activeSeasons, fieldVisits, trainingSessions, estimates, production] = await Promise.all([
    count('farmers'), count('farmers', [{ isActive: true }]), count('farms'), count('plots'), count('grower-groups', q.zoneId ? [{ zoneId: q.zoneId }] : []),
    count('villages'), count('zones'), count('crop-seasons', [{ status: 'ACTIVE' }, { closedAt: null }, { approvedAt: { not: null } }]), count('field-visits'), count('training-sessions'), count('crop-estimates'), count('production-records'),
  ])

  const tally = (items: [string, number][]) => [...items.reduce((m, [k, v]) => m.set(k, (m.get(k) ?? 0) + v), new Map<string, number>())].map(([name, value]) => ({ name, value: Math.round(value * 1000) / 1000 }))
  const farmerRows = await rows('farmers', { select: { createdAt: true, createdById: true, growerGroup: { select: { zone: { select: { name: true } } } } } })
  const seasons = await rows('plot-seasons', { select: { crop: { select: { name: true } }, plot: { select: { id: true, area: true } } } })
  const area = new Map(seasons.map((s) => [s.plot.id, Number(s.plot.area)]))

  const statuses: [string, number][] = []
  let pending = 0, verified = 0
  for (const r of RESOURCES.filter((x) => x.workflow)) {
    const w = where(r.key)
    if (!w) continue
    for (const g of await table(db, r.model).groupBy({ by: ['status'], where: w, _count: true })) {
      statuses.push([g.status, g._count])
      if (['SUBMITTED', 'UNDER_REVIEW'].includes(g.status)) pending += g._count
      if (['VERIFIED', 'APPROVED', 'LOCKED'].includes(g.status)) verified += g._count
    }
  }
  const visitRows = await rows('field-visits', { select: { createdById: true } })
  const activity = [...farmerRows, ...visitRows].map((x) => x.createdById)
  const people = await db.user.findMany({ where: { id: { in: [...new Set(activity)] }, userLocationMemberships: { some: { locationId: ctx.locationId, role: { key: 'FIELD_OFFICER' } } } }, select: { id: true, name: true } })
  const certs = where('certification-records')

  res.json({ data: {
    metrics: { farmers, activeFarmers, farms, plots, growerGroups, villages, zones, activeSeasons, fieldVisits, trainingSessions, estimates, production,
      cultivatedAreaHa: ctx.perms.has('cultivation.read') ? Math.round([...area.values()].reduce((a, b) => a + b, 0) * 1000) / 1000 : null, pendingSubmissions: pending, verifiedRecords: verified },
    charts: {
      registrations: tally(farmerRows.map((f) => [f.createdAt.toISOString().slice(0, 7), 1])).sort((a, b) => a.name.localeCompare(b.name)),
      farmersByZone: tally(farmerRows.map((f) => [f.growerGroup.zone.name, 1])),
      cropDistribution: tally(seasons.map((s) => [s.crop.name, 1])),
      areaByCrop: tally(seasons.map((s) => [s.crop.name, Number(s.plot.area)])),
      recordStatus: tally(statuses),
      officerActivity: tally(activity.flatMap((id) => { const p = people.find((x) => x.id === id); return p ? [[p.name, 1] as [string, number]] : [] })),
      certification: certs ? (await db.certificationRecord.groupBy({ by: ['certificationStatus'], where: certs as any, _count: true })).map((g) => ({ name: g.certificationStatus, value: g._count })) : [],
    },
  } })
})
