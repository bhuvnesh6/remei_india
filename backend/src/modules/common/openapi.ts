import { RESOURCES } from './registry.js'

const type = (t: string) => (t === 'int' ? { type: 'integer' } : t === 'decimal' ? { type: 'number' } : t === 'bool' ? { type: 'boolean' } : t === 'json' ? { type: 'object' } : { type: 'string' })

export function openapi() {
  const paths: Record<string, any> = {}
  const add = (path: string, method: string, summary: string, tag: string, body?: object) => {
    paths[path] ??= {}
    paths[path][method] = { summary, tags: [tag], parameters: [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })),
      ...(body ? { requestBody: { content: { 'application/json': { schema: body } } } } : {}), responses: { '200': { description: 'Success' }, '400': { description: 'Validation error' }, '401': { description: 'Not signed in' }, '403': { description: 'Not permitted' } } }
  }
  for (const r of RESOURCES) {
    const schema = { type: 'object', required: r.fields.filter((f) => f.required).map((f) => f.name),
      properties: Object.fromEntries(r.fields.map((f) => [f.name, { ...type(f.type), ...(f.options ? { enum: f.options } : {}), description: f.label }])) }
    add(`/${r.key}`, 'get', `List ${r.title}`, r.title); add(`/${r.key}`, 'post', `Create ${r.singular}`, r.title, schema)
    add(`/${r.key}/{id}`, 'get', `Get ${r.singular}`, r.title); add(`/${r.key}/{id}`, 'patch', `Update ${r.singular}`, r.title, schema)
    if (r.workflow) { add(`/${r.key}/{id}`, 'delete', 'Delete own draft', r.title); for (const a of ['submit', 'unlock', 'flag']) add(`/${r.key}/{id}/${a}`, 'post', `${a} ${r.singular}`, r.title) }
  }
  const other: [string, string, string][] = [
    ['/auth/login', 'post', 'Sign in'], ['/auth/logout', 'post', 'Sign out'], ['/auth/me', 'get', 'Current user'], ['/auth/change-password', 'post', 'Change password'],
    ['/locations', 'get', 'List locations'], ['/locations', 'post', 'Create location'], ['/locations/{id}', 'patch', 'Update location'], ['/locations/{id}/members', 'post', 'Add member'],
    ['/users', 'get', 'List users'], ['/users', 'post', 'Create user'], ['/users/{id}', 'get', 'User detail'], ['/users/{id}', 'patch', 'Update user'], ['/users/{id}/assignments', 'put', 'Set assignments'], ['/users/{id}/reset-password', 'post', 'Reset password'],
    ['/roles', 'get', 'List roles'], ['/roles/{key}/permissions', 'put', 'Set role permissions'], ['/permissions', 'get', 'List permissions'], ['/settings', 'get', 'Location settings'], ['/settings', 'patch', 'Update settings'],
    ['/reviews', 'get', 'Review queue'], ...['claim', 'verify', 'approve', 'request-correction', 'reject', 'resolve'].map((a) => [`/reviews/{id}/${a}`, 'post', a] as [string, string, string]),
    ['/crop-seasons/{id}/approve', 'post', 'Approve season'], ['/crop-seasons/{id}/close', 'post', 'Close season'], ['/bank-accounts/{id}/reveal', 'post', 'Reveal account number'], ['/farmers/{id}/reveal', 'post', 'Reveal ID number'],
    ['/attachments', 'get', 'List files'], ['/attachments', 'post', 'Upload file'], ['/attachments/{id}/download', 'get', 'Download file'], ['/dashboard/summary', 'get', 'Dashboard'],
    ['/reports', 'get', 'Report list'], ['/reports/{resource}', 'get', 'Run or export report'], ['/audit-logs', 'get', 'Audit logs'], ['/sync', 'get', 'Sync status'], ['/sync', 'post', 'Synchronize'], ['/meta', 'get', 'Form definitions'], ['/lookup/{resource}', 'get', 'Select options'], ['/health', 'get', 'Health check'],
  ]
  for (const [p, m, s] of other) add(p, m, s, p.split('/')[1])
  return { openapi: '3.0.3', info: { title: 'Remei Management Platform API', version: '1.0.0', description: 'Cookie session auth. Location-scoped calls need the X-Location-Id header. Mutations need X-Requested-With.' },
    servers: [{ url: '/api/v1' }], components: { securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'remei_session' } } }, security: [{ session: [] }], paths }
}
