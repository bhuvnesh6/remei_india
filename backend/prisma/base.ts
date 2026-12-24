import { db } from '../src/services/db.js'
import { PERMISSIONS, ROLES } from '../src/modules/permissions/catalog.js'

/** Production-safe and repeatable: roles, permissions and the Remei India location. No users or operational data. */
export async function seedBase() {
  for (const key of PERMISSIONS) await db.permission.upsert({ where: { key }, create: { key, description: key }, update: {} })
  for (const { permissions, ...role } of ROLES) {
    const existing = await db.role.findUnique({ where: { key: role.key } })
    const row = existing ?? (await db.role.create({ data: role }))
    // Default mappings are applied only when a role is first created, so later configuration is preserved.
    if (!existing) await db.rolePermission.createMany({ data: (await db.permission.findMany({ where: { key: { in: permissions } } })).map((p) => ({ roleId: row.id, permissionId: p.id })) })
  }
  return db.location.upsert({
    where: { slug: 'remei-india' }, update: {},
    create: { name: 'Remei India', slug: 'remei-india', countryCode: 'IN', timezone: 'Asia/Kolkata', currencyCode: 'INR', defaultLanguage: 'en', dateFormat: 'DD-MM-YYYY' },
  })
}
