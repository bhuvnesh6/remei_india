import { type Resource, str, ref, req, activeStatus } from '../common/types.js'

export const resources: Resource[] = [
  { key: 'zones', model: 'zone', title: 'Zones', singular: 'Zone', perm: 'grower_groups', label: (r) => `${r.name} (${r.code})`,
    fields: [str('name', 'Name', { required: true, search: true }), str('code', 'Code', { required: true, search: true }), activeStatus], children: [{ resource: 'grower-groups', fk: 'zoneId' }] },
  { key: 'grower-groups', model: 'growerGroup', title: 'Grower Groups', singular: 'Grower group', perm: 'grower_groups', label: (r) => `${r.name} (${r.code})`,
    fields: [ref('zoneId', 'Zone', 'zones'), str('name', 'Name', { required: true, search: true }), str('code', 'Code', { required: true, search: true }), str('groupType', 'Group type (e.g. ICS)', req), activeStatus],
    children: [{ resource: 'farmers', fk: 'growerGroupId' }] },
]
