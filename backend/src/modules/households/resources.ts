import { type Resource, text, int, ref } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [{
  key: 'households', model: 'household', title: 'Households', singular: 'Household', perm: 'households', workflow: true,
  include: { farmer: true }, label: (r) => `Household of ${r.farmer?.name ?? 'farmer'}`, scope: sc.byFarmer,
  filters: sc.farmerFilters((w) => ({ farmer: w })),
  fields: [ref('farmerId', 'Farmer', 'farmers'), int('memberCount', 'Members', { required: true, min: 0, max: 100 }), text('details', 'Details', { search: true })],
}]
