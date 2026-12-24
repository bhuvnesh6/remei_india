import { type Resource, str, date, ref, choice, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [{
  key: 'certification-records', model: 'certificationRecord', title: 'Certification', singular: 'Certification', perm: 'certification', workflow: true, scope: sc.byFarmer,
  include: { farmer: true }, label: (r) => `${r.standard} - ${r.farmer?.name}`, filters: sc.farmerFilters((w) => ({ farmer: w })), dateField: 'validUntil',
  fields: [ref('farmerId', 'Farmer', 'farmers'), str('standard', 'Standard', { required: true, search: true }),
    choice('certificationStatus', 'Certification status', ['APPLIED', 'IN_CONVERSION', 'CERTIFIED', 'SUSPENDED', 'EXPIRED'], req), date('validUntil', 'Valid until')],
}]
