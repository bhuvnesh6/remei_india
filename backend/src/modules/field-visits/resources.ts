import { type Resource, text, date, ref, choice, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [{
  key: 'field-visits', model: 'fieldVisit', title: 'Field Visits', singular: 'Field visit', perm: 'field_visits', workflow: true, dateField: 'visitedOn', scope: sc.byFarmer,
  include: { farmer: true }, label: (r) => `${r.visitType} - ${r.farmer?.name}`, filters: sc.farmerFilters((w) => ({ farmer: w })),
  fields: [ref('farmerId', 'Farmer', 'farmers'), ref('userId', 'Officer', 'users', { defaultSelf: true, required: false }), choice('visitType', 'Visit type', ['ADVISORY', 'INSPECTION', 'INTERNAL_AUDIT', 'FOLLOW_UP'], req),
    date('visitedOn', 'Visit date', req), text('findings', 'Findings', { search: true }), text('correctiveAction', 'Corrective action')],
}]
