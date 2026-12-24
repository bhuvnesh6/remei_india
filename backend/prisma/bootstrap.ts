import bcrypt from 'bcryptjs'
import { createInterface } from 'node:readline/promises'
import { db } from '../src/services/db.js'
import { audit } from '../src/services/audit.js'
import { seedBase } from './base.js'

async function main() {
  const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null
  const ask = async (env: string, q: string) => process.env[env] || (rl ? (await rl.question(`${q}: `)).trim() : '')
  const location = await seedBase()
  const name = await ask('BOOTSTRAP_ADMIN_NAME', 'Admin name')
  const email = (await ask('BOOTSTRAP_ADMIN_EMAIL', 'Admin email')).toLowerCase()
  const password = await ask('BOOTSTRAP_ADMIN_PASSWORD', 'Temporary password, 10+ characters (input is visible)')
  rl?.close()
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 10) throw new Error('Name, valid email and a password of at least 10 characters are required')
  const platform = process.env.BOOTSTRAP_PLATFORM_ADMIN === 'true'
  if (await db.userLocationMembership.count({ where: { locationId: location.id, role: { key: { startsWith: 'ADMIN_' } } } })) throw new Error('Remei India already has an admin. Sign in as that admin to add more.')
  if (await db.user.findUnique({ where: { email } })) throw new Error('A user with that email already exists')
  const role = await db.role.findUniqueOrThrow({ where: { key: 'ADMIN_OPERATIONS' } })
  await db.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12), mustChangePassword: true, isPlatformAdmin: platform } })
    await tx.userLocationMembership.create({ data: { userId: user.id, locationId: location.id, roleId: role.id } })
    await audit(tx, { locationId: location.id, userId: user.id, entity: 'users', recordId: user.id, action: 'BOOTSTRAP_ADMIN' })
  })
  console.log(`Created ${platform ? 'platform ' : ''}admin ${email} for ${location.name}. They must change the password at first sign-in.`)
}
main().catch((e) => { console.error(e.message); process.exitCode = 1 }).finally(() => db.$disconnect())
