import { type Resource, str, date, ref, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [
  { key: 'training-sessions', model: 'trainingSession', title: 'Training Sessions', singular: 'Training session', perm: 'training', workflow: true, dateField: 'heldOn',
    label: (r) => `${r.topic} (${new Date(r.heldOn).toISOString().slice(0, 10)})`,
    scope: (s) => ({ OR: [{ villageId: { in: s.villageIds } }, { userId: s.userId }] }),
    filters: { villageId: (id) => ({ villageId: id }) },
    fields: [str('topic', 'Topic', { required: true, search: true }), ref('villageId', 'Village', 'villages'), ref('userId', 'Trainer', 'users', { defaultSelf: true, required: false }), date('heldOn', 'Held on', req), str('photoKey', 'Photo reference')],
    children: [{ resource: 'training-attendance', fk: 'trainingSessionId' }] },
  { key: 'training-attendance', model: 'trainingAttendance', title: 'Attendance', singular: 'Attendance', perm: 'training', workflow: true, scope: sc.byFarmer,
    include: { farmer: true, trainingSession: true }, label: (r) => `${r.farmer?.name} - ${r.trainingSession?.topic}`, filters: sc.farmerFilters((w) => ({ farmer: w })),
    fields: [ref('trainingSessionId', 'Session', 'training-sessions'), ref('farmerId', 'Farmer', 'farmers')] },
]
