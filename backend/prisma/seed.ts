import { db } from '../src/services/db.js'
import { seedBase } from './base.js'

seedBase().then((l) => console.log(`Seeded roles, permissions and ${l.name}`)).catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => db.$disconnect())
