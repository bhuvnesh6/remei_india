import type { Tx } from './db.js'

const SECRET = /password|token|encrypted|accountNumber$|idNumber$/i
/** Strips secrets and converts Decimal/Date values into plain JSON. */
export function clean(value: unknown): any {
  if (value == null) return undefined
  return JSON.parse(JSON.stringify(value, (k, v) => (k && SECRET.test(k) ? '[redacted]' : v)))
}
export function audit(tx: Tx, e: { locationId: string | null; userId: string | null; entity: string; recordId?: string | null; action: string; oldValue?: unknown; newValue?: unknown; reason?: string | null }) {
  return tx.auditLog.create({ data: { ...e, oldValue: clean(e.oldValue), newValue: clean(e.newValue) } })
}
