import { PrismaClient, Prisma } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../config/env.js'

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) })
export type Tx = Prisma.TransactionClient
/** Dynamic delegate access for the generic record engine. */
export const table = (tx: Tx, model: string): any => (tx as any)[model]
