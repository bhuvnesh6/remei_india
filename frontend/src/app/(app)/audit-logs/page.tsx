'use client'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, Empty, ErrorNote, Loading, Pager, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { formatDate, label } from '@/lib/utils'
import { api, qs } from '@/services/api'
import type { Page } from '@/types'

export default function AuditLogs() {
  const { current } = useSession()
  const [f, setF] = useState<Record<string, string>>({}), [page, setPage] = useState(1)
  const set = (k: string, v: string) => { setPage(1); setF((x) => ({ ...x, [k]: v })) }
  const q = useQuery({ queryKey: ['audit', f, page], queryFn: () => api.get<Page>(`/audit-logs${qs({ ...f, page })}`) })
  const users = useQuery({ queryKey: ['lookup', 'users', ''], queryFn: async () => (await api.get<{ data: { id: string; label: string }[] }>('/lookup/users')).data })
  return (
    <Card title="Audit history">
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="field !w-44" placeholder="Entity, e.g. farmers" value={f.entity ?? ''} onChange={(e) => set('entity', e.target.value)} />
        <input className="field !w-44" placeholder="Action, e.g. UPDATE" value={f.action ?? ''} onChange={(e) => set('action', e.target.value.toUpperCase())} />
        <select aria-label="User" className="field !w-auto" value={f.userId ?? ''} onChange={(e) => set('userId', e.target.value)}><option value="">All users</option>{users.data?.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</select>
        {['from', 'to'].map((k) => <label key={k} className="flex items-center gap-1 text-xs text-slate-500">{label(k)}<input type="date" className="field !w-auto" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></label>)}
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorNote error={q.error} /> : !q.data?.data.length ? <Empty text="No matching entries" /> : <>
        <Table head={['When', 'User', 'Action', 'Entity', 'Reason', 'Changes']}>{q.data.data.map((a) => (
          <tr key={a.id}><td className="whitespace-nowrap">{formatDate(a.createdAt, current.location.dateFormat, current.location.timezone, true)}</td><td>{a.userName ?? '—'}</td><td>{label(a.action)}</td><td>{label(a.entity)}</td><td>{a.reason ?? '—'}</td>
            <td><details><summary className="cursor-pointer text-xs">View</summary><pre className="max-w-md overflow-auto text-xs">{JSON.stringify({ before: a.oldValue, after: a.newValue }, null, 2)}</pre></details></td></tr>
        ))}</Table>
        <Pager {...q.data.meta} onPage={setPage} />
      </>}
    </Card>
  )
}
