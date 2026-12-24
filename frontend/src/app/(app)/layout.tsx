'use client'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut, Menu, Sprout, WifiOff } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { PasswordForm } from '@/components/password-form'
import { Button, Card, ErrorNote, Loading } from '@/components/ui'
import { NAV } from '@/config/nav'
import { SessionContext } from '@/hooks/session'
import { cn } from '@/lib/utils'
import { api, currentLocation, setLocation } from '@/services/api'
import { flush, pending } from '@/services/outbox'
import type { Me } from '@/types'

export default function AppLayout({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter(), cache = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api.get<{ data: Me }>('/auth/me')).data })
  const [locationId, setId] = useState(''), [menu, setMenu] = useState(false), [online, setOnline] = useState(true), [queued, setQueued] = useState(0)
  const data = me.data
  const current = data?.memberships.find((m) => m.location.id === locationId) ?? data?.memberships[0]
  if (current && currentLocation() !== current.location.id) setLocation(current.location.id)

  useEffect(() => { setId(currentLocation()) }, [])
  useEffect(() => { if ((me.error as { status?: number } | null)?.status === 401) router.replace('/login') }, [me.error, router])
  useEffect(() => setMenu(false), [path])
  useEffect(() => {
    if (!data || !current) return
    const update = () => { setOnline(navigator.onLine); setQueued(pending(data.user.id).length) }
    const reconnect = () => { update(); void flush(data.user.id).then(() => cache.invalidateQueries()).catch(() => {}) }
    update(); reconnect()
    window.addEventListener('online', reconnect); window.addEventListener('offline', update); window.addEventListener('outbox', update)
    return () => { window.removeEventListener('online', reconnect); window.removeEventListener('offline', update); window.removeEventListener('outbox', update) }
  }, [data?.user.id, current?.location.id]) // eslint-disable-line

  const logout = async () => { await api.post('/auth/logout'); cache.clear(); router.replace('/login') }
  if (me.isLoading) return <Loading />
  if (!data) return <div className="p-6"><ErrorNote error={me.error} /></div>
  if (data.user.mustChangePassword) return <main className="mx-auto max-w-md p-6"><Card title="Set a new password to continue"><PasswordForm /></Card></main>
  if (!current) return <main className="p-6"><Card title="No location access">Your account has no active location. Ask an administrator.<div className="pt-3"><Button onClick={logout}>Sign out</Button></div></Card></main>

  const can = (p: string) => current.permissions.includes(p)
  // A resource's permission group decides visibility; the backend enforces it again on every call.
  const readable: Record<string, string> = { states: 'geography', zones: 'grower_groups', 'grower-groups': 'grower_groups', farmers: 'farmers', households: 'households', farms: 'farms', 'crop-seasons': 'crops', 'plot-seasons': 'cultivation',
    'field-visits': 'field_visits', 'training-sessions': 'training', 'certification-records': 'certification', 'compliance-records': 'compliance' }
  const items = NAV.filter((n) => (n.platform ? data.user.isPlatformAdmin : n.perm ? can(n.perm) : n.resources ? can(`${readable[n.resources[0]]}.read`) : true))
  const active = (n: (typeof NAV)[number]) => (n.resources ? n.resources.some((r) => path === `/r/${r}` || path.startsWith(`/r/${r}/`)) : n.href === '/' ? path === '/' : path.startsWith(n.href))
  const title = items.find(active)?.title ?? 'Account'

  return (
    <SessionContext.Provider value={{ me: data, current }}>
      <div className="min-h-screen lg:flex">
        <aside className={cn('w-60 shrink-0 border-r border-line bg-white max-lg:fixed max-lg:inset-y-0 max-lg:z-20 max-lg:overflow-y-auto max-lg:shadow-lg', !menu && 'max-lg:hidden')}>
          <p className="flex items-center gap-2 px-4 py-4 font-semibold"><Sprout className="size-5 text-brand" />Remei</p>
          <nav className="space-y-0.5 px-2 pb-4">{items.map((n) => (
            <Link key={n.href} href={n.href} className={cn('flex items-center gap-2.5 rounded-md px-3 py-2 text-sm', active(n) ? 'bg-green-50 font-medium text-brand-dark' : 'text-slate-600 hover:bg-surface')}><n.icon className="size-4" />{n.title}</Link>
          ))}</nav>
        </aside>
        {menu && <button aria-label="Close menu" className="fixed inset-0 z-10 bg-black/30 lg:hidden" onClick={() => setMenu(false)} />}
        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-3">
            <Button variant="ghost" className="lg:hidden" aria-label="Menu" onClick={() => setMenu(true)}><Menu className="size-5" /></Button>
            <h1 className="mr-auto font-semibold">{title}</h1>
            {!online && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800"><WifiOff className="size-3" />Offline</span>}
            {queued > 0 && <Link href="/sync" className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">{queued} waiting to sync</Link>}
            {data.memberships.length > 1
              ? <select aria-label="Location" className="field !w-auto" value={current.location.id} onChange={(e) => { setLocation(e.target.value); setId(e.target.value); cache.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' }); router.push('/') }}>{data.memberships.map((m) => <option key={m.location.id} value={m.location.id}>{m.location.name}</option>)}</select>
              : <span className="text-sm text-slate-600">{current.location.name}</span>}
            <Link href="/account" className="text-right text-sm leading-tight"><span className="block font-medium">{data.user.name}</span><span className="text-xs text-slate-500">{current.role.name}</span></Link>
            <Button variant="outline" size="sm" onClick={logout}><LogOut className="size-3.5" />Logout</Button>
          </header>
          {/* Keyed by location so no screen keeps another workspace's state. */}
          <main key={current.location.id} className="space-y-4 p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </SessionContext.Provider>
  )
}
