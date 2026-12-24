/** Permission catalogue and default role matrix, derived from the roles in the reference design. */
export const RECORD_GROUPS = ['farmers', 'households', 'bank_accounts', 'farms', 'cultivation', 'field_visits', 'training', 'certification', 'compliance'] as const
export const MASTER_GROUPS = ['geography', 'grower_groups', 'crops'] as const

const all = <T extends string>(groups: readonly string[], ...actions: T[]) => groups.flatMap((g) => actions.map((a) => `${g}.${a}`))

export const PERMISSIONS: string[] = [
  ...all(RECORD_GROUPS, 'read', 'create', 'update', 'submit'),
  ...all(MASTER_GROUPS, 'read', 'create', 'update'),
  'seasons.approve', 'bank_accounts.approve', 'bank_accounts.reveal',
  'users.read', 'users.create', 'users.update', 'users.deactivate',
  'reviews.read', 'reviews.verify', 'reviews.approve', 'reviews.reject',
  'records.correct', 'records.flag', 'records.unlock',
  'audit_logs.read', 'reports.read', 'reports.export', 'dashboard.read', 'settings.manage', 'sync.use', 'sync.review',
]

const masterRead = all(MASTER_GROUPS, 'read')
const production = ['farmers', 'farms', 'cultivation', 'field_visits', 'training', 'certification', 'compliance']
const admin = PERMISSIONS.filter((p) => p !== 'records.correct').concat('records.correct')

export const ROLES: { key: string; name: string; accessLevel: string; scope: 'LOCATION' | 'ASSIGNED'; description: string; permissions: string[] }[] = [
  { key: 'ADMIN_CEO', name: 'Admin - CEO', accessLevel: 'Full control', scope: 'LOCATION', description: 'Policy and final approvals', permissions: admin },
  { key: 'ADMIN_OPERATIONS', name: 'Admin - Operations Manager', accessLevel: 'Full control', scope: 'LOCATION', description: 'Users, monitoring and approvals', permissions: admin },
  { key: 'MIS_MANAGER', name: 'MIS Manager', accessLevel: 'Edit', scope: 'LOCATION', description: 'Verifies submissions and maintains records',
    permissions: [...all(RECORD_GROUPS, 'read', 'create', 'update', 'submit'), ...all(MASTER_GROUPS, 'read', 'create', 'update'), 'users.read', 'reviews.read', 'reviews.verify', 'reviews.reject',
      'records.correct', 'records.flag', 'audit_logs.read', 'reports.read', 'reports.export', 'dashboard.read', 'sync.use', 'sync.review'] },
  { key: 'PRODUCTION_MANAGER', name: 'Production Manager', accessLevel: 'View only', scope: 'LOCATION', description: 'Monitors production modules',
    permissions: [...masterRead, ...all(production, 'read'), 'records.flag', 'reports.read', 'reports.export', 'dashboard.read'] },
  { key: 'ZONAL_MANAGER', name: 'Zonal Manager', accessLevel: 'View only', scope: 'ASSIGNED', description: 'Views assigned zones, ICS or grower groups',
    permissions: [...masterRead, ...all([...production, 'households'], 'read'), 'reviews.read', 'records.flag', 'reports.read', 'reports.export', 'dashboard.read'] },
  { key: 'FIELD_OFFICER', name: 'Extension / Training Officer', accessLevel: 'Data entry', scope: 'ASSIGNED', description: 'Enters data for assigned farmers and villages',
    permissions: [...masterRead, ...all(['farmers', 'households', 'bank_accounts', 'farms', 'cultivation', 'field_visits', 'training'], 'read', 'create', 'update', 'submit'),
      'certification.read', 'compliance.read', 'dashboard.read', 'sync.use'] },
]
