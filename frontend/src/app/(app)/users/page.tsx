'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, Button, Card, Dialog, Empty, ErrorNote, Loading, Pager, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { api, qs } from '@/services/api'
import type { Page, Row } from '@/types'

export default function Users() {
  const { can } = useSession()
  const cache = useQueryClient()
  const [f, setF] = useState({ q: '', roleKey: '', status: '', page: 1 }), [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', roleKey: 'FIELD_OFFICER' })
  const list = useQuery({ queryKey: ['users', f], queryFn: () => api.get<Page>(`/users${qs(f)}`) })
  const roles = useQuery({ queryKey: ['roles'], queryFn: async () => (await api.get<{ data: Row[] }>('/roles')).data })
  const create = useMutation({ mutationFn: () => api.post('/users', { ...form, password: form.password || undefined }), onSuccess: () => { setOpen(false); setForm({ ...form, name: '', email: '', password: '' }); return cache.invalidateQueries({ queryKey: ['users'] }) } })
  return (
    <Card title="Users" actions={can('users.create') && <Button size="sm" onClick={() => { create.reset(); setOpen(true) }}>Add user</Button>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="field !w-56" placeholder="Search name or email" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} />
        <select className="field !w-auto" aria-label="Role" value={f.roleKey} onChange={(e) => setF({ ...f, roleKey: e.target.value, page: 1 })}><option value="">All roles</option>{roles.data?.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select>
        <select className="field !w-auto" aria-label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select>
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorNote error={list.error} /> : !list.data?.data.length ? <Empty /> : <>
        <Table head={['Name', 'Email', 'Role', 'Status', '']}>{list.data.data.map((u) => (
          <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.roleName}</td><td><Badge value={u.status} /></td><td className="text-right"><Link className="font-medium text-brand hover:underline" href={`/users/${u.id}`}>Open</Link></td></tr>
        ))}</Table>
        <Pager {...list.data.meta} onPage={(page) => setF({ ...f, page })} />
      </>}
      <Dialog title="Add user" open={open} onClose={() => setOpen(false)}>
        <form className="space-y-3 text-sm" onSubmit={(e) => { e.preventDefault(); create.mutate() }}>
          <label className="block">Name<input className="field mt-1" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="block">Email<input className="field mt-1" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="block">Temporary password (10+ characters; leave blank if the account already exists)<input className="field mt-1" type="password" autoComplete="new-password" minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          <label className="block">Role<select className="field mt-1" value={form.roleKey} onChange={(e) => setForm({ ...form, roleKey: e.target.value })}>{roles.data?.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></label>
          <ErrorNote error={create.error} />
          <div className="flex gap-2"><Button type="submit" disabled={create.isPending}>Create</Button><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button></div>
        </form>
      </Dialog>
    </Card>
  )
}
