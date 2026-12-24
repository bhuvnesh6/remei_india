import { Router } from 'express'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { can, platformOnly, requireLocation, requireUser } from '../auth/context.js'
import { addMember, newUser } from '../users/routes.js'

const fields = {
  name: z.string().trim().min(1).max(120), countryCode: z.string().length(2).toUpperCase(), currencyCode: z.string().length(3).toUpperCase(),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true } catch { return false } }, 'Unknown timezone'),
  defaultLanguage: z.string().min(2).max(10), dateFormat: z.string().min(6).max(20),
}
export const locations = Router()

locations.get('/locations', requireUser, async (req, res) => {
  const where = req.user!.isPlatformAdmin ? {} : { userLocationMemberships: { some: { userId: req.user!.id, status: 'ACTIVE' as const } } }
  res.json({ data: await db.location.findMany({ where, orderBy: { name: 'asc' } }) })
})
locations.post('/locations', requireUser, platformOnly, async (req, res) => {
  const body = z.object({ ...fields, slug: z.string().regex(/^[a-z0-9-]{3,40}$/) }).strict().parse(req.body)
  const row = await db.$transaction(async (tx) => {
    const l = await tx.location.create({ data: body })
    await audit(tx, { locationId: l.id, userId: req.user!.id, entity: 'locations', recordId: l.id, action: 'CREATE', newValue: body })
    return l
  })
  res.status(201).json({ data: row })
})
locations.patch('/locations/:id', requireUser, platformOnly, async (req, res) => {
  const id = z.string().uuid().parse(req.params.id)
  const body = z.object({ ...fields, status: z.enum(['ACTIVE', 'INACTIVE']) }).partial().strict().parse(req.body)
  const row = await db.$transaction(async (tx) => {
    const old = await tx.location.findUniqueOrThrow({ where: { id } })
    const l = await tx.location.update({ where: { id }, data: body })
    await audit(tx, { locationId: id, userId: req.user!.id, entity: 'locations', recordId: id, action: 'UPDATE', oldValue: old, newValue: body })
    return l
  })
  res.json({ data: row })
})
locations.post('/locations/:id/members', requireUser, platformOnly, async (req, res) => {
  const id = z.string().uuid().parse(req.params.id)
  const body = newUser.parse(req.body)
  await db.location.findUniqueOrThrow({ where: { id } })
  await db.$transaction((tx) => addMember(tx, id, req.user!.id, body))
  res.status(201).json({ ok: true })
})

/** Settings of the currently selected location. */
export const settings = Router()
const settingsSchema = z.object({
  geoLabels: z.partialRecord(z.enum(['states', 'districts', 'blocks', 'villages', 'zones', 'grower-groups']), z.string().max(40)),
  disabledModules: z.array(z.enum(['households', 'bank_accounts', 'field_visits', 'training', 'certification', 'compliance'])),
  submissionDeadlineDays: z.number().int().min(1).max(365).nullable(),
  languages: z.array(z.string().max(10)).max(10),
}).partial().strict()

settings.get('/settings', requireUser, requireLocation, async (req, res) => {
  const location = await db.location.findUniqueOrThrow({ where: { id: req.ctx!.locationId } })
  res.json({ data: { location, settings: req.ctx!.settings } })
})
settings.patch('/settings', requireUser, requireLocation, can('settings.manage'), async (req, res) => {
  const { locationId, userId } = req.ctx!
  const body = z.object({ profile: z.object(fields).partial().strict().optional(), settings: settingsSchema.optional() }).strict().parse(req.body)
  await db.$transaction(async (tx) => {
    if (body.profile) await tx.location.update({ where: { id: locationId }, data: body.profile })
    for (const [key, value] of Object.entries(body.settings ?? {})) {
      if (value === null) await tx.locationSetting.deleteMany({ where: { locationId, key } })
      else await tx.locationSetting.upsert({ where: { locationId_key: { locationId, key } }, create: { locationId, key, value }, update: { value } })
    }
    await audit(tx, { locationId, userId, entity: 'location_settings', recordId: locationId, action: 'UPDATE', oldValue: req.ctx!.settings, newValue: body })
  })
  res.json({ ok: true })
})
