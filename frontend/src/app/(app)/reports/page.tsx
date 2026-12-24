'use client'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { Badge, Button, Card, Empty, ErrorNote, Loading, Pager, Table } from '@/components/ui'
import { LookupFilter, useValue, WORKFLOW_STATUSES } from '@/features/record-list'
import { useMeta, useSession } from '@/hooks/session'
import { label } from '@/lib/utils'
import { api, qs } from '@/services/api'
import type { Page } from '@/types'

export default function Reports() {
  const { can } = useSession()
  const meta = useMeta(), cell = useValue()
  const [key, setKey] = useState('farmers'), [filters, setFilters] = useState<Record<string, string>>({}), [page, setPage] = useState(1)
  const list = useQuery({ queryKey: ['reports'], queryFn: async () => (await api.get<{ data: { key: string; title: string }[] }>('/reports')).data })
  const selected = list.data?.find((r) => r.key === key) ?? list.data?.[0]
  const resource = meta.data?.find((r) => r.key === selected?.key)
  const set = (k: string) => (v: string) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })) }
  const rows = useQuery({ queryKey: ['report', resource?.key, filters, page], enabled: !!resource, queryFn: () => api.get<Page>(`/reports/${resource!.key}${qs({ ...filters, page })}`) })
  const csv = useMutation({ mutationFn: () => api.download(`/reports/${resource!.key}${qs({ ...filters, format: 'csv' })}`, `${resource!.key}.csv`) })
  if (list.isLoading || meta.isLoading) return <Loading />
  if (list.error) return <ErrorNote error={list.error} />
  if (!resource) return <Empty text="No reports available" />
  const columns = resource.fields.filter((f) => f.type !== 'secret' && f.type !== 'json').slice(0, 7)
  return (
    <Card title="Reports" actions={can('reports.export') && <Button size="sm" onClick={() => csv.mutate()} disabled={csv.isPending}><Download className="size-3.5" />Export CSV</Button>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <select aria-label="Report" className="field !w-auto" value={resource.key} onChange={(e) => { setKey(e.target.value); setFilters({}); setPage(1) }}>{list.data!.map((r) => <option key={r.key} value={r.key}>{r.title}</option>)}</select>
        {resource.filters.filter((k) => ['villageId', 'zoneId', 'seasonId', 'cropId'].includes(k)).map((k) => <LookupFilter key={k} name={k} value={filters[k] ?? ''} onChange={set(k)} />)}
        {resource.workflow && <select aria-label="Status" className="field !w-auto" value={filters.status ?? ''} onChange={(e) => set('status')(e.target.value)}><option value="">All statuses</option>{WORKFLOW_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>}
        {['from', 'to'].map((k) => <label key={k} className="flex items-center gap-1 text-xs text-slate-500">{label(k)}<input type="date" className="field !w-auto" value={filters[k] ?? ''} onChange={(e) => set(k)(e.target.value)} /></label>)}
      </div>
      <ErrorNote error={rows.error ?? csv.error} />
      {rows.isLoading ? <Loading /> : !rows.data?.data.length ? <Empty /> : <>
        <Table head={[...columns.map((f) => f.label), ...(resource.workflow ? ['Record status'] : [])]}>{rows.data.data.map((r) => <tr key={r.id}>{columns.map((f) => <td key={f.name}>{cell(f, r)}</td>)}{resource.workflow && <td><Badge value={r.status} /></td>}</tr>)}</Table>
        <Pager {...rows.data.meta} onPage={setPage} />
      </>}
    </Card>
  )
}
