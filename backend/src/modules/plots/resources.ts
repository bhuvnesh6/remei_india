import { type Resource, str, dec, ref } from '../common/types.js'
import * as sc from '../common/scopes.js'

import { badRequest } from '../../utils/errors.js'
export const resources: Resource[] = [{
  key: 'plots', model: 'plot', title: 'Plots', singular: 'Plot', perm: 'farms', workflow: true, label: (r) => r.plotCode, scope: sc.byFarm,
  filters: { farmerId: (id) => ({ farm: { farmOwnerships: { some: { farmerId: id } } } }), villageId: (id) => ({ farm: { villageId: id } }) },
  fields: [str('plotCode', 'Plot code', { required: true, search: true }), ref('farmId', 'Farm', 'farms'), dec('area', 'Area (ha)', { required: true, min: 0 }), dec('organicArea', 'Organic area (ha)', { min: 0 }),
    dec('latitude', 'Latitude', { min: -90, max: 90 }), dec('longitude', 'Longitude', { min: -180, max: 180 })],
  children: [{ resource: 'plot-seasons', fk: 'plotId' }, { resource: 'environmental-records', fk: 'plotId' }],
  validate: async (_tx, _ctx, d) => { if (d.organicArea != null && Number(d.organicArea) > Number(d.area)) throw badRequest('Organic area cannot exceed plot area') },
}]
