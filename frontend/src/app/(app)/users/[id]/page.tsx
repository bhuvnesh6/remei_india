'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Ask } from '@/components/ask'
import { Badge, Button, Card, Empty, ErrorNote, Loading, Notice, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { formatDate, label } from '@/lib/utils'
import { api } from '@/services/api'
import type { Row } from '@/types'

const KINDS = [['zoneIds', 'zones', 'Zones'], ['growerGroupIds', 'grower-groups', 'Grower groups'], ['villageIds', 'villages', 'Villages'], ['farmerIds', 'farmers', 'Individual farmers']] as const

function Picker({ resource, title, value, onChange, disabled }: { resource: string; title: string; value: string[]; onChange: (v: string[]) => void; disabled: boolean }) {
  const [q, setQ] = useState('')
  const options = useQuery({ queryKey: ['lookup', resource, q], queryFn: async () => (await api.get<{ data: { id: string; label: string }[] }>(`/lookup/${resource}?q=${encodeURIComponent(q)}`)).data })
  return (
    <fieldset className="text-sm"><legend className="mb-1 font-medium">{title} ({value.length})</legend>
      <input className="field mb-1" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="max-h-40 overflow-y-auto rounded-md border border-line p-2">{options.data?.map((o) => (
        <label key={o.id} className="flex gap-2"><input type="checkbox" disabled={disabled} checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />{o.label}</label>
      ))}{options.data?.length === 0 && <span className="text-slate-500">None</span>}</div>
    </fieldset>
  )
}

export default function UserDetail() {
  const { id } = useParams<{ id: string }>()
  const { me, can, current } = useSession()
  const cache = useQueryClient()
  const user = useQuery({ queryKey: ['user', id], queryFn: async () => (await api.get<{ data: Row }>(`/users/${id}`)).data })
  const roles = useQuery({ queryKey: ['roles'], queryFn: async () => (await api.get<{ data: Row[] }>('/roles')).data })
  const [name, setName] = useState(''), [roleKey, setRole] = useState(''), [password, setPassword] = useState('')
  const [assigned, setAssigned] = useState<Record<string, string[]>>({ zoneIds: [], growerGroupIds: [], villageIds: [], farmerIds: [] })
  useEffect(() => {
    const u = user.data
    if (!u) return
    setName(u.name); setRole(u.roleKey)
    setAssigned({ zoneIds: u.geo.flatMap((g: Row) => g.zoneId ?? []), growerGroupIds: u.geo.flatMap((g: Row) => g.growerGroupId ?? []), villageIds: u.geo.flatMap((g: Row) => g.villageId ?? []), farmerIds: u.farmers.map((f: Row) => f.farmerId) })
  }, [user.data])
  const refresh = () => cache.invalidateQueries()
  const save = useMutation({ mutationFn: () => api.patch(`/users/${id}`, { name, ...(id !== me.user.id && roleKey !== user.data!.roleKey ? { roleKey } : {}) }), onSuccess: refresh })
  const assign = useMutation({ mutationFn: () => api.put(`/users/${id}/assignments`, assigned), onSuccess: refresh })
  if (user.isLoading) return <Loading />
  if (user.error) return <ErrorNote error={user.error} />
  const u = user.data!
  const editable = can('users.update'), self = id === me.user.id
  return <>
    <Link href="/users" className="text-sm text-brand hover:underline">← Users</Link>
    <Card title={<>{u.name} <Badge value={u.status} /></>} actions={!self && can('users.deactivate') && <Ask size="sm" variant={u.status === 'ACTIVE' ? 'danger' : 'primary'} text={u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} title={`${u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${u.name} in this location?`} run={() => api.patch(`/users/${id}`, { status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })} />}>
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label>Name<input className="field mt-1" disabled={!editable} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Email<input className="field mt-1" disabled value={u.email} /></label>
        <label>Role<select className="field mt-1" disabled={!editable || self} value={roleKey} onChange={(e) => setRole(e.target.value)}>{roles.data?.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></label>
      </div>
      {editable && <div className="mt-3 space-y-2"><Button onClick={() => save.mutate()} disabled={save.isPending}>Save changes</Button><ErrorNote error={save.error} />{save.isSuccess && <Notice>Saved</Notice>}</div>}
    </Card>
    <Card title="Assigned area (limits zonal managers and field officers)">
      <div className="grid gap-3 md:grid-cols-2">{KINDS.map(([key, resource, title]) => <Picker key={key} resource={resource} title={title} disabled={!editable || self} value={assigned[key]} onChange={(v) => setAssigned((a) => ({ ...a, [key]: v }))} />)}</div>
      {editable && !self && <div className="mt-3 space-y-2"><Button onClick={() => assign.mutate()} disabled={assign.isPending}>Save assignments</Button><ErrorNote error={assign.error} />{assign.isSuccess && <Notice>Assignments saved</Notice>}</div>}
    </Card>
    {editable && !self && <Card title="Account recovery">
      <div className="flex flex-wrap items-end gap-2 text-sm"><label>New temporary password<input type="password" autoComplete="new-password" className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <Ask text="Reset password" title="Reset password and sign the user out?" run={() => api.post(`/users/${id}/reset-password`, { password })} done={() => setPassword('')} /></div>
    </Card>}
    {can('audit_logs.read') && <Card title="Recent activity">{!u.activity.length ? <Empty text="No activity" /> : <Table head={['When', 'Action', 'Record']}>{u.activity.map((a: Row) => (
      <tr key={a.id}><td>{formatDate(a.createdAt, current.location.dateFormat, current.location.timezone, true)}</td><td>{label(a.action)}</td><td>{label(a.entity)}</td></tr>
    ))}</Table>}</Card>}
  </>
}
