import { type Resource, str, int, date, ref, req, activeStatus } from '../common/types.js'

import { badRequest } from '../../utils/errors.js'
export const resources: Resource[] = [
  { key: 'crops', model: 'crop', title: 'Crops', singular: 'Crop', perm: 'crops', label: (r) => r.name, children: [{ resource: 'seed-varieties', fk: 'cropId' }],
    fields: [str('name', 'Name', { required: true, search: true }), str('cropCode', 'Crop code', { required: true, search: true }), activeStatus] },
  { key: 'seed-varieties', model: 'seedVariety', title: 'Seed Varieties', singular: 'Seed variety', perm: 'crops', label: (r) => r.varietyName,
    fields: [ref('cropId', 'Crop', 'crops'), str('varietyName', 'Variety', { required: true, search: true }), str('seedType', 'Seed type', req), activeStatus] },
  { key: 'crop-seasons', model: 'cropSeason', title: 'Crop Seasons', singular: 'Crop season', perm: 'crops', label: (r) => `${r.name} ${r.year}`, dateField: 'startDate',
    fields: [str('name', 'Name', { required: true, search: true }), int('year', 'Year', { required: true, min: 2000, max: 2100 }), date('startDate', 'Start date', req), date('endDate', 'End date', req), activeStatus],
    validate: async (_tx, _ctx, d) => { if (new Date(d.endDate) < new Date(d.startDate)) throw badRequest('End date is before start date') } },
  { key: 'agricultural-inputs', model: 'agriculturalInput', title: 'Agricultural Inputs', singular: 'Input', perm: 'crops', label: (r) => `${r.name} (${r.unit})`,
    fields: [str('name', 'Name', { required: true, search: true }), str('category', 'Category', { required: true, search: true }), str('unit', 'Unit', req), activeStatus] },
]
