/** Offline queue for new field entries. Kept in this browser until the server accepts them. */
import { api, ApiError, currentLocation, store } from './api'

export interface Op { idempotencyKey: string; clientId: string; resource: string; operation: 'create'; data: Record<string, unknown>; submit?: boolean; savedAt: string; error?: string; status: 'PENDING' | 'FAILED' | 'CONFLICT' }
const key = (userId: string) => `remei:outbox:${userId}:${currentLocation()}`

export const pending = (userId: string) => store.get<Op[]>(key(userId), [])
const save = (userId: string, ops: Op[]) => { store.set(key(userId), ops); window.dispatchEvent(new Event('outbox')) }
export function enqueue(userId: string, resource: string, data: Record<string, unknown>) {
  save(userId, [...pending(userId), { idempotencyKey: crypto.randomUUID(), clientId: crypto.randomUUID(), resource, operation: 'create', data, savedAt: new Date().toISOString(), status: 'PENDING' }])
}
export const discard = (userId: string, k: string) => save(userId, pending(userId).filter((o) => o.idempotencyKey !== k))

let running = false
export async function flush(userId: string) {
  const queue = pending(userId)
  if (running || !queue.length || !navigator.onLine) return
  running = true
  try {
    const operations = queue.slice(0, 100).map(({ savedAt: _s, error: _e, status: _t, ...op }) => op)
    const res = await api.post<{ data: { idempotencyKey: string; status: string; error?: string }[] }>('/sync', { operations })
    const by = new Map(res.data.map((r) => [r.idempotencyKey, r]))
    save(userId, pending(userId).flatMap((o) => { const r = by.get(o.idempotencyKey); return !r ? [o] : r.status === 'APPLIED' ? [] : [{ ...o, status: r.status as Op['status'], error: r.error }] }))
  } catch (e) {
    if (e instanceof ApiError) throw e
  } finally { running = false }
}
