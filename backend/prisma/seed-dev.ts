/** Fictional sample data for development. Refuses to run in production. */
import bcrypt from 'bcryptjs'
import { db, table } from '../src/services/db.js'
import { seedBase } from './base.js'
import { buildContext } from '../src/modules/auth/context.js'
import { byKey } from '../src/modules/common/registry.js'
import { createRecord } from '../src/modules/common/service.js'
import { approveSeason, review, submit } from '../src/modules/reviews/workflow.js'

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Development seed is disabled in production')
  const loc = await seedBase()
  if (await db.farmer.count({ where: { locationId: loc.id } })) return console.log('Sample data already present')
  const password = process.env.DEV_SEED_PASSWORD
  if (!password || password.length < 10) throw new Error('Set DEV_SEED_PASSWORD (10+ characters) for the sample users')
  const passwordHash = await bcrypt.hash(password, 10)
  const user = async (name: string, email: string, roleKey: string) => {
    const u = await db.user.upsert({ where: { email }, update: {}, create: { name, email, passwordHash, isPlatformAdmin: false, mustChangePassword: false } })
    const role = await db.role.findUniqueOrThrow({ where: { key: roleKey } })
    await db.userLocationMembership.upsert({ where: { userId_locationId: { userId: u.id, locationId: loc.id } }, update: {}, create: { userId: u.id, locationId: loc.id, roleId: role.id } })
    return u
  }
  const ceo = await user('Sample CEO', 'ceo@dev.invalid', 'ADMIN_CEO')
  const ops = await user('Sample Operations Manager', 'ops@dev.invalid', 'ADMIN_OPERATIONS')
  const mis = await user('Sample MIS Manager', 'mis@dev.invalid', 'MIS_MANAGER')
  await user('Sample Production Manager', 'production@dev.invalid', 'PRODUCTION_MANAGER')
  const zonal = await user('Sample Zonal Manager', 'zonal@dev.invalid', 'ZONAL_MANAGER')
  const officer = await user('Sample Field Officer', 'officer@dev.invalid', 'FIELD_OFFICER')

  const make = async (userId: string, key: string, data: object) => {
    const ctx = await buildContext(userId, loc.id)
    return db.$transaction((tx) => createRecord(tx, byKey.get(key)!, ctx, data))
  }
  const state = await make(ops.id, 'states', { name: 'Madhya Pradesh', code: 'MP' })
  const district = await make(ops.id, 'districts', { stateId: state.id, name: 'Khargone', code: 'KHG' })
  const block = await make(ops.id, 'blocks', { districtId: district.id, name: 'Kasrawad', code: 'KSW' })
  const zone = await make(ops.id, 'zones', { name: 'Sample North Zone', code: 'NZ' })
  const group = await make(ops.id, 'grower-groups', { zoneId: zone.id, name: 'Sample ICS 1', code: 'ICS1', groupType: 'ICS' })
  const villages = []
  for (const [name, code] of [['Sample Village A', 'VA'], ['Sample Village B', 'VB']]) villages.push(await make(ops.id, 'villages', { blockId: block.id, name, code }))
  await db.userGeoAssignment.create({ data: { locationId: loc.id, userId: zonal.id, zoneId: zone.id } })
  for (const v of villages) await db.userGeoAssignment.create({ data: { locationId: loc.id, userId: officer.id, villageId: v.id } })

  const crop = await make(mis.id, 'crops', { name: 'Cotton', cropCode: 'COT' })
  const variety = await make(mis.id, 'seed-varieties', { cropId: crop.id, varietyName: 'Sample non-GMO variety', seedType: 'NON_GMO' })
  const input = await make(mis.id, 'agricultural-inputs', { name: 'Vermicompost', category: 'Organic manure', unit: 'kg' })
  const year = new Date().getFullYear()
  const season = await make(mis.id, 'crop-seasons', { name: 'Kharif', year, startDate: `${year}-06-01`, endDate: `${year}-12-31` })
  await approveSeason(await buildContext(ceo.id, loc.id), season.id)

  for (const [i, name] of ['Asha Sample', 'Ravi Sample', 'Meena Sample', 'Suresh Sample'].entries()) {
    const n = i + 1, village = villages[i % 2]
    const farmer = await make(officer.id, 'farmers', { farmerCode: `F-00${n}`, name, villageId: village.id, growerGroupId: group.id, consentAt: new Date().toISOString() })
    await make(officer.id, 'households', { farmerId: farmer.id, memberCount: 3 + i })
    const farm = await make(officer.id, 'farms', { farmCode: `FM-00${n}`, villageId: village.id, totalArea: 2 + i * 0.5 })
    await make(officer.id, 'farm-ownership', { farmId: farm.id, farmerId: farmer.id, ownershipType: 'OWNED', share: 100 })
    const plot = await make(officer.id, 'plots', { farmId: farm.id, plotCode: `P-00${n}`, area: 1 + i * 0.25, organicArea: 1 })
    const ps = await make(officer.id, 'plot-seasons', { plotId: plot.id, cropId: crop.id, cropSeasonId: season.id, farmingMethod: i % 2 ? 'IN_CONVERSION' : 'ORGANIC', cropStage: 'HARVESTED' })
    await make(officer.id, 'plot-season-seeds', { plotSeasonId: ps.id, seedVarietyId: variety.id, quantity: 4 })
    await make(officer.id, 'irrigation-records', { plotSeasonId: ps.id, source: 'Borewell', method: 'Drip' })
    await make(officer.id, 'input-applications', { plotSeasonId: ps.id, agriculturalInputId: input.id, quantity: 200, appliedOn: `${year}-07-10` })
    await make(officer.id, 'crop-estimates', { plotSeasonId: ps.id, expectedQuantity: 900 + i * 50, estimatedOn: `${year}-09-15` })
    await make(officer.id, 'field-visits', { farmerId: farmer.id, visitType: 'ADVISORY', visitedOn: `${year}-08-0${n}`, findings: 'Sample finding' })
    if (i < 3) await submit(byKey.get('farmers')!, await buildContext(officer.id, loc.id), farmer.id)
    if (i < 2) {
      const rv = await db.submissionReview.findFirstOrThrow({ where: { recordId: farmer.id } })
      await review(await buildContext(mis.id, loc.id), rv.id, 'verify')
      if (i < 1) await review(await buildContext(ops.id, loc.id), rv.id, 'approve')
    }
  }
  const session = await make(officer.id, 'training-sessions', { topic: 'Sample composting training', villageId: villages[0].id, heldOn: `${year}-07-01` })
  const first = await table(db, 'farmer').findFirst({ where: { locationId: loc.id, farmerCode: 'F-001' } })
  await make(officer.id, 'training-attendance', { trainingSessionId: session.id, farmerId: first.id })
  console.log('Sample data created. Users: ceo, ops, mis, production, zonal, officer @dev.invalid')
}
main().catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => db.$disconnect())
