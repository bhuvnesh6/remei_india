'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Ask } from '@/components/ask'
import { Badge, Button, Card, Dialog, ErrorNote, Loading, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { api } from '@/services/api'
import type { Row } from '@/types'

const EMPTY = { name: '', slug: '', countryCode: '', currencyCode: '', timezone: '', defaultLanguage: 'en', dateFormat: 'DD-MM-YYYY' }
const ADMIN = { name: '', email: '', password: '', roleKey: 'ADMIN_OPERATIONS' }

export default function Locations() {
  const { me } = useSession()
  const cache = useQueryClient()
  const q = useQuery({ queryKey: ['locations'], queryFn: async () => (await api.get<{ data: Row[] }>('/locations')).data })
  const [adding, setAdding] = useState(false), [form, setForm] = useState(EMPTY), [target, setTarget] = useState<Row | null>(null), [admin, setAdmin] = useState(ADMIN)
  const create = useMutation({ mutationFn: () => api.post('/locations', form), onSuccess: () => { setAdding(false); setForm(EMPTY); return cache.invalidateQueries() } })
  const member = useMutation({ mutationFn: () => api.post(`/locations/${target!.id}/members`, { ...admin, password: admin.password || undefined }), onSuccess: () => { setTarget(null); setAdmin(ADMIN); return cache.invalidateQueries() } })
  if (!me.user.isPlatformAdmin) return <ErrorNote error={new Error('Platform administrator access required')} />
  if (q.isLoading) return <Loading />
  const inputs = (value: Row, set: (v: any) => void, keys: string[]) => keys.map((k) => <label key={k} className="block">{k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}<input className="field mt-1" type={k === 'password' ? 'password' : 'text'} value={value[k]} onChange={(e) => set({ ...value, [k]: e.target.value })} /></label>)
  return (
    <Card title="Locations" actions={<Button size="sm" onClick={() => setAdding(true)}>Add location</Button>}>
      <ErrorNote error={q.error} />
      <Table head={['Name', 'Country', 'Currency', 'Timezone', 'Status', '']}>{q.data?.map((l) => (
        <tr key={l.id}><td>{l.name}</td><td>{l.countryCode}</td><td>{l.currencyCode}</td><td>{l.timezone}</td><td><Badge value={l.status} /></td>
          <td className="flex justify-end gap-1"><Button size="sm" variant="outline" onClick={() => setTarget(l)}>Add admin</Button>
            <Ask size="sm" text={l.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} title={`Change status of ${l.name}?`} run={() => api.patch(`/locations/${l.id}`, { status: l.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })} /></td></tr>
      ))}</Table>
      <Dialog title="Add location" open={adding} onClose={() => setAdding(false)}><form className="space-y-2 text-sm" onSubmit={(e) => { e.preventDefault(); create.mutate() }}>{inputs(form, setForm, Object.keys(EMPTY))}<ErrorNote error={create.error} /><Button type="submit">Create</Button></form></Dialog>
      <Dialog title={`Add an admin for ${target?.name}`} open={!!target} onClose={() => setTarget(null)}><form className="space-y-2 text-sm" onSubmit={(e) => { e.preventDefault(); member.mutate() }}>{inputs(admin, setAdmin, ['name', 'email', 'password'])}<p className="text-xs text-slate-500">Leave the password blank for an existing account.</p><ErrorNote error={member.error} /><Button type="submit">Add admin</Button></form></Dialog>
    </Card>
  )
}
