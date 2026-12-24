export class ApiError extends Error { constructor(public status: number, public code: string, message: string) { super(message) } }

const KEY = 'remei:location'
export const store = {
  get<T>(k: string, fallback: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback } catch { return fallback } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ } },
}
export const currentLocation = () => store.get<string>(KEY, '')
export const setLocation = (id: string) => store.set(KEY, id)

async function send(method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = { 'x-requested-with': 'remei-web' }
  if (currentLocation()) headers['x-location-id'] = currentLocation()
  const form = body instanceof FormData
  if (body !== undefined && !form) headers['content-type'] = 'application/json'
  const res = await fetch(`/api/v1${path}`, { method, headers, body: body === undefined ? undefined : form ? body : JSON.stringify(body) })
  if (!res.ok) {
    const e = (await res.json().catch(() => null))?.error
    if (res.status === 401 && !path.startsWith('/auth/')) window.location.href = '/login'
    throw new ApiError(res.status, e?.code ?? 'ERROR', e?.message ?? 'The server could not be reached')
  }
  return res
}
const json = async <T>(r: Response) => (r.status === 204 ? (undefined as T) : ((await r.json()) as T))
export const api = {
  get: <T = any>(p: string) => send('GET', p).then((r) => json<T>(r)),
  post: <T = any>(p: string, b: unknown = {}) => send('POST', p, b).then((r) => json<T>(r)),
  put: <T = any>(p: string, b: unknown) => send('PUT', p, b).then((r) => json<T>(r)),
  patch: <T = any>(p: string, b: unknown) => send('PATCH', p, b).then((r) => json<T>(r)),
  delete: (p: string) => send('DELETE', p).then(() => undefined),
  async download(p: string, name: string) {
    const url = URL.createObjectURL(await (await send('GET', p)).blob())
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    a.click(); URL.revokeObjectURL(url)
  },
}
export const qs = (o: Record<string, unknown>) => { const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)])).toString(); return s ? `?${s}` : '' }
