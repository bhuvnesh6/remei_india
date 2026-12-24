import { type Resource, str, datetime, json, ref, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

import { badRequest } from '../../utils/errors.js'
const either = (a: string, b: string): Resource['validate'] => async (_t, _c, d) => { if (!d[a] && !d[b]) throw badRequest(`Select ${a.replace('Id', '')} or ${b.replace('Id', '')}`) }
const farmerFarm = (key: string, model: string, title: string): Resource => ({
  key, model, title, singular: title.replace(/s$/, ''), perm: 'compliance', workflow: true, scope: sc.farmerOrFarm,
  label: (r) => `${r.recordType} ${r.period}`, filters: { farmerId: (id) => ({ farmerId: id }) }, validate: either('farmerId', 'farmId'),
  fields: [ref('farmerId', 'Farmer', 'farmers', { required: false }), ref('farmId', 'Farm', 'farms', { required: false }),
    str('recordType', 'Record type', { required: true, search: true }), str('period', 'Period', req), json('data', 'Assessment data (JSON)')],
})
export const resources: Resource[] = [
  { key: 'environmental-records', model: 'environmentalRecord', title: 'Environmental Records', singular: 'Environmental record', perm: 'compliance', workflow: true, dateField: 'observedAt',
    scope: (s) => ({ OR: [sc.byFarm(s), sc.byPlot(s)] }), label: (r) => r.recordType, validate: either('farmId', 'plotId'),
    fields: [ref('farmId', 'Farm', 'farms', { required: false }), ref('plotId', 'Plot', 'plots', { required: false }), str('recordType', 'Record type', { required: true, search: true }), datetime('observedAt', 'Observed at', req), json('data', 'Data (JSON)')] },
  { key: 'social-records', model: 'socialRecord', title: 'Social Records', singular: 'Social record', perm: 'compliance', workflow: true,
    scope: (s) => ({ OR: [sc.byFarmer(s), { household: sc.byFarmer(s) }] }), label: (r) => r.assessmentType, validate: either('farmerId', 'householdId'),
    fields: [ref('farmerId', 'Farmer', 'farmers', { required: false }), ref('householdId', 'Household', 'households', { required: false }), str('assessmentType', 'Assessment type', { required: true, search: true }), json('data', 'Data (JSON)')] },
  farmerFarm('economic-records', 'economicRecord', 'Economic Records'),
  farmerFarm('compliance-records', 'complianceRecord', 'Compliance Records'),
]
