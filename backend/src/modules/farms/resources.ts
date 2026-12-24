import { type Resource, str, dec, ref, choice, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

import { badRequest } from '../../utils/errors.js'
export const resources: Resource[] = [
  { key: 'farms', model: 'farm', title: 'Farms', singular: 'Farm', perm: 'farms', workflow: true, label: (r) => r.farmCode, scope: sc.farmScope,
    filters: { villageId: (id) => ({ villageId: id }), farmerId: (id) => ({ farmOwnerships: { some: { farmerId: id } } }), zoneId: (id) => ({ farmOwnerships: { some: { farmer: { growerGroup: { zoneId: id } } } } }) },
    fields: [str('farmCode', 'Farm code', { required: true, search: true }), ref('villageId', 'Village', 'villages'), dec('totalArea', 'Total area (ha)', { required: true, min: 0 }),
      dec('latitude', 'Latitude', { min: -90, max: 90 }), dec('longitude', 'Longitude', { min: -180, max: 180 })],
    children: [{ resource: 'farm-ownership', fk: 'farmId' }, { resource: 'plots', fk: 'farmId' }, { resource: 'environmental-records', fk: 'farmId' }] },
  { key: 'farm-ownership', model: 'farmOwnership', title: 'Farm Ownership', singular: 'Ownership', perm: 'farms', workflow: true,
    include: { farm: true, farmer: true }, label: (r) => `${r.farmer?.name} - ${r.farm?.farmCode}`,
    scope: (s) => ({ farmer: sc.farmerScope(s) }),
    filters: sc.farmerFilters((w) => ({ farmer: w })),
    fields: [ref('farmId', 'Farm', 'farms'), ref('farmerId', 'Farmer', 'farmers'), choice('ownershipType', 'Ownership type', ['OWNED', 'LEASED', 'SHARED', 'FAMILY'], req), dec('share', 'Share (%)', { required: true, min: 0, max: 100 })],
    validate: async (tx, ctx, d, id) => {
      await tx.$queryRaw`SELECT 1 FROM farms WHERE id = ${d.farmId}::uuid FOR UPDATE`
      const sum = await tx.farmOwnership.aggregate({ where: { locationId: ctx.locationId, farmId: d.farmId, ...(id ? { id: { not: id } } : {}) }, _sum: { share: true } })
      if (Number(sum._sum.share ?? 0) + Number(d.share) > 100) throw badRequest('Ownership shares for this farm would exceed 100%')
    } },
]
