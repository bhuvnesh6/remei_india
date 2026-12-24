import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { createApp } from '../src/app.js'
import { db } from '../src/services/db.js'
import { seedBase } from '../prisma/base.js'

const app = createApp()
const PASSWORD = 'Test-password-123'
let india: string, tz: string
type Client = ReturnType<typeof client>
function client(agent: ReturnType<typeof request.agent>, location: string) {
  const call = (m: 'get' | 'post' | 'patch' | 'put' | 'delete', url: string) => agent[m](`/api/v1${url}`).set('x-requested-with', 'test').set('x-location-id', location)
  return { get: (u: string) => call('get', u), post: (u: string, b?: object) => call('post', u).send(b ?? {}), patch: (u: string, b: object) => call('patch', u).send(b), put: (u: string, b: object) => call('put', u).send(b), delete: (u: string) => call('delete', u), at: (l: string) => client(agent, l) }
}
async function login(email: string, location: string) {
  const agent = request.agent(app)
  await agent.post('/api/v1/auth/login').set('x-requested-with', 'test').send({ email, password: PASSWORD }).expect(200)
  return client(agent, location)
}
async function user(email: string, roleKey: string, locationId: string) {
  const role = await db.role.findUniqueOrThrow({ where: { key: roleKey } })
  const u = await db.user.upsert({ where: { email }, update: {}, create: { name: email.split('@')[0], email, passwordHash: await bcrypt.hash(PASSWORD, 4), isPlatformAdmin: false, mustChangePassword: false } })
  await db.userLocationMembership.create({ data: { userId: u.id, locationId, roleId: role.id } })
  return u.id
}
const created = async (c: Client, url: string, body: object) => { const r = await c.post(url, body); expect(r.status, JSON.stringify(r.body)).toBe(201); return r.body.data }

async function world(c: Client, prefix: string) {
  const state = await created(c, '/states', { name: 'State', code: `${prefix}S` })
  const district = await created(c, '/districts', { stateId: state.id, name: 'District', code: `${prefix}D` })
  const block = await created(c, '/blocks', { districtId: district.id, name: 'Block', code: `${prefix}B` })
  const village = await created(c, '/villages', { blockId: block.id, name: 'Village A', code: `${prefix}VA` })
  const other = await created(c, '/villages', { blockId: block.id, name: 'Village B', code: `${prefix}VB` })
  const zone = await created(c, '/zones', { name: 'Zone', code: `${prefix}Z` })
  const group = await created(c, '/grower-groups', { zoneId: zone.id, name: 'Group A', code: `${prefix}G`, groupType: 'ICS' })
  const otherGroup = await created(c, '/grower-groups', { zoneId: (await created(c, '/zones', { name: 'Zone 2', code: `${prefix}Z2` })).id, name: 'Group B', code: `${prefix}G2`, groupType: 'ICS' })
  return { state, village, other, zone, group, otherGroup }
}

let admin: Client, ceo: Client, mis: Client, prod: Client, zonal: Client, officer: Client, tzAdmin: Client
let w: Awaited<ReturnType<typeof world>>, t: typeof w, tzFarmer: any, officerId: string

beforeAll(async () => {
  const tables = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename::text AS tablename FROM pg_tables WHERE schemaname='public' AND tablename <> '_prisma_migrations'`
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((x) => `"${x.tablename}"`).join(',')} CASCADE`)
  india = (await seedBase()).id
  tz = (await db.location.create({ data: { name: 'Test Tanzania', slug: 'test-tz', countryCode: 'TZ', timezone: 'Africa/Dar_es_Salaam', currencyCode: 'TZS', defaultLanguage: 'en', dateFormat: 'DD-MM-YYYY' } })).id
  await user('admin@t.invalid', 'ADMIN_OPERATIONS', india); await user('ceo@t.invalid', 'ADMIN_CEO', india); await user('mis@t.invalid', 'MIS_MANAGER', india)
  await user('prod@t.invalid', 'PRODUCTION_MANAGER', india); const zonalId = await user('zonal@t.invalid', 'ZONAL_MANAGER', india)
  officerId = await user('officer@t.invalid', 'FIELD_OFFICER', india); await user('tz@t.invalid', 'ADMIN_OPERATIONS', tz)
  ;[admin, ceo, mis, prod, zonal, officer] = await Promise.all(['admin', 'ceo', 'mis', 'prod', 'zonal', 'officer'].map((n) => login(`${n}@t.invalid`, india)))
  tzAdmin = await login('tz@t.invalid', tz)
  w = await world(admin, 'IN'); t = await world(tzAdmin, 'TZ')
  tzFarmer = await created(tzAdmin, '/farmers', { farmerCode: 'F-1', name: 'Tanzania Farmer', villageId: t.village.id, growerGroupId: t.group.id })
  await db.userGeoAssignment.create({ data: { locationId: india, userId: officerId, villageId: w.village.id } })
  await db.userGeoAssignment.create({ data: { locationId: india, userId: zonalId, zoneId: w.zone.id } })
})
afterAll(() => db.$disconnect())

const farmer = (code: string, extra: object = {}) => ({ farmerCode: code, name: `Farmer ${code}`, villageId: w.village.id, growerGroupId: w.group.id, ...extra })

describe('authentication and validation', () => {
  it('rejects bad passwords, anonymous calls, missing CSRF header and unknown fields', async () => {
    await request(app).post('/api/v1/auth/login').set('x-requested-with', 't').send({ email: 'admin@t.invalid', password: 'nope-nope-nope' }).expect(401)
    await request(app).get('/api/v1/farmers').set('x-location-id', india).expect(401)
    await request(app).post('/api/v1/auth/login').send({ email: 'admin@t.invalid', password: PASSWORD }).expect(403)
    await admin.post('/farmers', farmer('X', { locationId: tz })).expect(400)
    await admin.post('/farmers', { name: 'no code' }).expect(400)
  })
  it('lets an admin create a user who must change the password first', async () => {
    await admin.post('/users', { name: 'New', email: 'new@t.invalid', password: PASSWORD, roleKey: 'MIS_MANAGER' }).expect(201)
    const c = await login('new@t.invalid', india)
    expect((await c.get('/farmers').expect(403)).body.error.code).toBe('PASSWORD_CHANGE_REQUIRED')
    await c.post('/auth/change-password', { currentPassword: PASSWORD, newPassword: 'Another-password-1' }).expect(200)
    await c.get('/farmers').expect(200)
    await mis.post('/users', { name: 'x', email: 'x@t.invalid', password: PASSWORD, roleKey: 'ADMIN_CEO' }).expect(403)
  })
})

describe('location isolation', () => {
  it('denies the other workspace, even by id', async () => {
    await admin.at(tz).get('/farmers').expect(403)
    await admin.get(`/farmers/${tzFarmer.id}`).expect(404)
    await admin.patch(`/farmers/${tzFarmer.id}`, { name: 'hacked', reason: 'x' }).expect(404)
    await admin.delete(`/farmers/${tzFarmer.id}`).expect(404)
    await admin.post(`/farmers/${tzFarmer.id}/submit`).expect(404)
    await admin.post(`/farmers/${tzFarmer.id}/unlock`, { reason: 'x' }).expect(404)
    await admin.get(`/users/${(await db.user.findUniqueOrThrow({ where: { email: 'tz@t.invalid' } })).id}`).expect(404)
    const list = await admin.get('/farmers?pageSize=100').expect(200)
    expect(list.body.data.map((f: any) => f.id)).not.toContain(tzFarmer.id)
  })
  it('refuses cross-location links in the API and in the database', async () => {
    await admin.post('/farmers', farmer('F-X', { villageId: t.village.id })).expect(400)
    await admin.post('/districts', { stateId: t.state.id, name: 'x', code: 'x' }).expect(400)
    await expect(db.farmer.create({ data: { locationId: india, villageId: t.village.id, growerGroupId: w.group.id, farmerCode: 'raw', name: 'raw', isActive: true, createdById: officerId } })).rejects.toThrow(/cross-location/)
    await expect(db.farmer.update({ where: { id: tzFarmer.id }, data: { locationId: india } })).rejects.toThrow()
  })
  it('allows the same farmer code in two locations but not twice in one', async () => {
    await created(admin, '/farmers', farmer('F-1'))
    await admin.post('/farmers', farmer('F-1')).expect(409)
  })
})

describe('roles and geographic scope', () => {
  let inside: any, outside: any
  beforeAll(async () => {
    inside = await created(officer, '/farmers', farmer('S-IN'))
    outside = await created(admin, '/farmers', farmer('S-OUT', { villageId: w.other.id, growerGroupId: w.otherGroup.id }))
  })
  it('limits officers and zonal managers to their assignment', async () => {
    for (const c of [officer, zonal]) {
      const ids = (await c.get('/farmers?pageSize=100').expect(200)).body.data.map((f: any) => f.id)
      expect(ids).toContain(inside.id); expect(ids).not.toContain(outside.id)
      await c.get(`/farmers/${outside.id}`).expect(404)
    }
    await officer.post('/farmers', farmer('S-NO', { villageId: w.other.id, growerGroupId: w.otherGroup.id })).expect(403)
    expect(await db.farmer.count({ where: { farmerCode: 'S-NO' } })).toBe(0)
    await officer.post('/households', { farmerId: outside.id, memberCount: 2 }).expect(400)
    expect((await officer.get('/dashboard/summary').expect(200)).body.data.metrics.farmers).toBe(2) // S-IN and F-1, both in the assigned village
  })
  it('keeps view-only roles read-only', async () => {
    await prod.post('/farmers', farmer('P-1')).expect(403)
    await prod.patch(`/farmers/${inside.id}`, { name: 'x' }).expect(403)
    await zonal.patch(`/farmers/${inside.id}`, { name: 'x' }).expect(403)
    await prod.get('/bank-accounts').expect(403)
    await prod.post(`/farmers/${inside.id}/flag`, { reason: 'Check the contact number' }).expect(200)
    await officer.get('/audit-logs').expect(403)
  })
})

describe('maker-checker', () => {
  const openReview = async (id: string) => (await db.submissionReview.findFirstOrThrow({ where: { recordId: id, status: { in: ['PENDING', 'IN_REVIEW', 'VERIFIED'] } } })).id
  it('runs draft to approved, locks, and only an admin unlocks with a reason', async () => {
    const f = await created(officer, '/farmers', farmer('W-1'))
    await officer.post(`/farmers/${f.id}/submit`).expect(200)
    await officer.patch(`/farmers/${f.id}`, { name: 'x' }).expect(403)
    const rv = await openReview(f.id)
    await officer.post(`/reviews/${rv}/verify`).expect(403)
    await ceo.post(`/reviews/${rv}/approve`).expect(409)
    await mis.post(`/reviews/${rv}/verify`).expect(200)
    await mis.post(`/reviews/${rv}/approve`).expect(403)
    await mis.patch(`/farmers/${f.id}`, { name: 'x', reason: 'r' }).expect(409)
    await admin.post(`/reviews/${rv}/approve`).expect(200)
    await admin.patch(`/farmers/${f.id}`, { name: 'x' }).expect(409)
    await mis.post(`/farmers/${f.id}/unlock`, { reason: 'r' }).expect(403)
    await admin.post(`/farmers/${f.id}/unlock`, {}).expect(400)
    await admin.post(`/farmers/${f.id}/unlock`, { reason: 'Spelling' }).expect(200)
    await officer.patch(`/farmers/${f.id}`, { name: 'Fixed' }).expect(200)
  })
  it('stops self-approval, and an MIS edit moves verification to someone else', async () => {
    const own = await created(mis, '/farmers', farmer('W-2'))
    await mis.post(`/farmers/${own.id}/submit`).expect(200)
    await mis.post(`/reviews/${await openReview(own.id)}/verify`).expect(403)
    const f = await created(officer, '/farmers', farmer('W-3'))
    await officer.post(`/farmers/${f.id}/submit`).expect(200)
    await mis.patch(`/farmers/${f.id}`, { name: 'Corrected' }).expect(400)
    await mis.patch(`/farmers/${f.id}`, { name: 'Corrected', reason: 'Typo' }).expect(200)
    const rv = await openReview(f.id)
    await mis.post(`/reviews/${rv}/verify`).expect(403)
    await admin.post(`/reviews/${rv}/verify`).expect(200)
    await admin.post(`/reviews/${rv}/approve`).expect(403)
    await ceo.post(`/reviews/${rv}/approve`).expect(200)
  })
  it('protects bank and identity numbers and requires admin approval', async () => {
    const f = await created(officer, '/farmers', farmer('W-4', { idType: 'OTHER', idNumber: 'ID99998888' }))
    expect(JSON.stringify(f)).not.toContain('ID99998888')
    const b = await created(officer, '/bank-accounts', { farmerId: f.id, accountHolder: 'Holder', accountNumber: '123456789012', ifsc: 'TEST0000001' })
    expect(JSON.stringify(b)).not.toContain('123456789012'); expect(b.accountNumberMasked).toBe('••••9012')
    await officer.post(`/bank-accounts/${b.id}/reveal`).expect(403)
    expect((await admin.post(`/bank-accounts/${b.id}/reveal`).expect(200)).body.data).toBe('123456789012')
    await officer.post(`/bank-accounts/${b.id}/submit`).expect(200)
    const rv = await openReview(b.id)
    await mis.post(`/reviews/${rv}/verify`).expect(200)
    await mis.post(`/reviews/${rv}/approve`).expect(403)
    await admin.post(`/reviews/${rv}/approve`).expect(200)
    const logs = JSON.stringify(await db.auditLog.findMany())
    expect(logs).not.toContain('123456789012'); expect(logs).not.toContain('ID99998888'); expect(logs).toContain('BANK_CHANGE_APPROVE')
    await expect(db.auditLog.deleteMany()).rejects.toThrow()
    const csv = (await admin.get('/reports/farmers?format=csv').expect(200)).text
    expect(csv).not.toContain('ID99998888'); expect(csv).not.toContain('8888')
  })
})

describe('cultivation chain and season close', () => {
  it('links farm, plot and season, validates them and locks on close', async () => {
    const f = await created(admin, '/farmers', farmer('C-1'))
    const farm = await created(admin, '/farms', { farmCode: 'FM1', villageId: w.village.id, totalArea: 2 })
    await created(admin, '/farm-ownership', { farmId: farm.id, farmerId: f.id, ownershipType: 'OWNED', share: 60 })
    const second = await created(admin, '/farmers', farmer('C-2'))
    await admin.post('/farm-ownership', { farmId: farm.id, farmerId: second.id, ownershipType: 'FAMILY', share: 50 }).expect(400)
    await admin.post('/plots', { farmId: farm.id, plotCode: 'P0', area: 1, organicArea: 2 }).expect(400)
    const plot = await created(admin, '/plots', { farmId: farm.id, plotCode: 'P1', area: 1.5 })
    const crop = await created(mis, '/crops', { name: 'Cotton', cropCode: 'C' })
    const season = await created(mis, '/crop-seasons', { name: 'Kharif', year: 2026, startDate: '2026-06-01', endDate: '2026-12-31' })
    const body = { plotId: plot.id, cropId: crop.id, cropSeasonId: season.id, farmingMethod: 'ORGANIC' }
    await admin.post('/plot-seasons', body).expect(400)
    await mis.post(`/crop-seasons/${season.id}/approve`).expect(403)
    await ceo.post(`/crop-seasons/${season.id}/approve`).expect(200)
    const ps = await created(admin, '/plot-seasons', body)
    await created(admin, '/production-records', { plotSeasonId: ps.id, quantity: 500, unit: 'KG', harvestDate: '2026-11-01' })
    expect((await admin.get(`/plot-seasons?farmerId=${f.id}&seasonId=${season.id}`).expect(200)).body.meta.total).toBe(1)
    const summary = (await admin.get('/dashboard/summary').expect(200)).body.data
    expect(summary.metrics.cultivatedAreaHa).toBe(1.5)
    await ceo.post(`/crop-seasons/${season.id}/close`, {}).expect(200)
    await admin.patch(`/plot-seasons/${ps.id}`, { soilNotes: 'late' }).expect(409)
    await admin.post('/crop-estimates', { plotSeasonId: ps.id, expectedQuantity: 1, estimatedOn: '2026-12-01' }).expect(409)
  })
})

describe('sync and settings', () => {
  it('is idempotent and never overwrites a newer record', async () => {
    const clientId = randomUUID()
    const op = { idempotencyKey: randomUUID(), clientId, resource: 'farmers', operation: 'create', data: farmer('Y-1') }
    const first = (await officer.post('/sync', { operations: [op] }).expect(200)).body.data[0]
    expect(first.status, first.error).toBe('APPLIED'); expect(first.recordId).toBe(clientId)
    expect((await officer.post('/sync', { operations: [op] }).expect(200)).body.data[0].duplicate).toBe(true)
    expect(await db.farmer.count({ where: { farmerCode: 'Y-1' } })).toBe(1)
    await officer.patch(`/farmers/${clientId}`, { name: 'Newer' }).expect(200)
    const stale = { idempotencyKey: randomUUID(), clientId, resource: 'farmers', operation: 'update', baseVersion: 1, data: { name: 'Older' } }
    expect((await officer.post('/sync', { operations: [stale] }).expect(200)).body.data[0].status).toBe('CONFLICT')
    expect((await db.farmer.findUniqueOrThrow({ where: { id: clientId } })).name).toBe('Newer')
  })
  it('enforces disabled modules in the backend', async () => {
    await admin.patch('/settings', { settings: { disabledModules: ['training'] } }).expect(200)
    await admin.get('/training-sessions').expect(403)
    await tzAdmin.get('/training-sessions').expect(200)
    await admin.patch('/settings', { settings: { disabledModules: [] } }).expect(200)
  })
  it('has no procurement or payment endpoints', async () => {
    for (const p of ['payments', 'settlements', 'procurement-lots', 'procurement-rates']) await admin.get(`/${p}`).expect(404)
  })
})
