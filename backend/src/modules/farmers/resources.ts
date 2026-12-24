import { type Resource, str, datetime, secret, bool, ref, choice } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [{
  key: 'farmers', model: 'farmer', title: 'Farmers', singular: 'Farmer', perm: 'farmers', workflow: true, label: (r) => `${r.name} (${r.farmerCode})`,
  scope: sc.farmerScope,
  filters: { villageId: (id) => ({ villageId: id }), zoneId: (id) => ({ growerGroup: { zoneId: id } }) },
  fields: [
    str('farmerCode', 'Farmer code', { required: true, search: true }), str('name', 'Name', { required: true, search: true }), str('contact', 'Contact', { search: true }),
    ref('villageId', 'Village', 'villages'), ref('growerGroupId', 'Grower group', 'grower-groups'),
    choice('idType', 'ID type', ['AADHAAR', 'PAN', 'VOTER_ID', 'PASSPORT', 'NATIONAL_ID', 'OTHER']), secret('idNumber', 'ID number'),
    str('photoKey', 'Photo reference'), datetime('consentAt', 'Consent given at'), bool('isActive', 'Active farmer'),
  ],
  children: [
    { resource: 'households', fk: 'farmerId' }, { resource: 'farm-ownership', fk: 'farmerId' }, { resource: 'bank-accounts', fk: 'farmerId' },
    { resource: 'field-visits', fk: 'farmerId' }, { resource: 'training-attendance', fk: 'farmerId' }, { resource: 'certification-records', fk: 'farmerId' },
    { resource: 'social-records', fk: 'farmerId' }, { resource: 'economic-records', fk: 'farmerId' }, { resource: 'compliance-records', fk: 'farmerId' },
  ],
}]
