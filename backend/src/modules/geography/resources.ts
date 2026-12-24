import { type Resource, str, ref, activeStatus } from '../common/types.js'

const base = (key: string, model: string, title: string, singular: string, extra: any[], children: { resource: string; fk: string }[] = []): Resource => ({
  key, model, title, singular, perm: 'geography', children,
  fields: [...extra, str('name', 'Name', { required: true, search: true }), str('code', 'Code', { required: true, search: true }), activeStatus],
  label: (r) => `${r.name} (${r.code})`,
})
export const resources: Resource[] = [
  base('states', 'state', 'States', 'State', [], [{ resource: 'districts', fk: 'stateId' }]),
  base('districts', 'district', 'Districts', 'District', [ref('stateId', 'State', 'states')], [{ resource: 'blocks', fk: 'districtId' }]),
  base('blocks', 'block', 'Blocks', 'Block', [ref('districtId', 'District', 'districts')], [{ resource: 'villages', fk: 'blockId' }]),
  base('villages', 'village', 'Villages', 'Village', [ref('blockId', 'Block', 'blocks')], [{ resource: 'farmers', fk: 'villageId' }, { resource: 'farms', fk: 'villageId' }, { resource: 'training-sessions', fk: 'villageId' }]),
]
