'use client'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, Button, Card, Dialog, Empty, ErrorNote, Loading, Pager, Table } from '@/components/ui'
import { useMeta, useSession } from '@/hooks/session'
import { formatDate, label } from '@/lib/utils'
import { api, qs } from '@/services/api'
import type { Field, Page, Resource, Row } from '@/types'
import { RecordForm } from './record-form'

export function useValue() {
  const { current } = useSession()
  return (f: Field, row: Row) => {
    const v = f.type === 'ref' ? row[`${f.name.replace(/Id$/, '')}Label`] : f.type === 'secret' ? row[`${f.name}Masked`] : row[f.name]
    if (v == null || v === '') return '—'
    if (f.name === 'status') return <Badge value={v} />
    if (f.type === 'date') return formatDate(v, current.location.dateFormat)
    if (f.type === 'datetime') return formatDate(v, current.location.dateFormat, current.location.timezone, true)
    if (f.type === 'enum') return label(v)
    if (f.type === 'bool') return v ? 'Yes' : 'No'
    if (f.type === 'json') return <code className="text-xs">{JSON.stringify(v)}</code>
    return String(v)
  }
}

const FILTERS: Record<string, [string, string]> = { villageId: ['villages', 'All villages'], zoneId: ['zones', 'All zones'], seasonId: ['crop-seasons', 'All seasons'], cropId: ['crops', 'All crops'], farmerId: ['farmers', 'All farmers'] }
export function LookupFilter({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  const [ref, all] = FILTERS[name]
  const q = useQuery({ queryKey: ['lookup', ref, ''], queryFn: async () => (await api.get<{ data: { id: string; label: string }[] }>(`/lookup/${ref}`)).data })
  if (q.error) return null
  return <select aria-label={all} className="field !w-auto" value={value} onChange={(e) => onChange(e.target.value)}><option value="">{all}</option>{q.data?.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
}
export const WORKFLOW_STATUSES = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'VERIFIED', 'APPROVED', 'REJECTED', 'LOCKED']

export function RecordList({ resource, fixed = {} }: { resource: Resource; fixed?: Record<string, string> }) {
  const meta = useMeta()
  const cell = useValue()
  const [page, setPage] = useState(1), [filters, setFilters] = useState<Record<string, string>>({}), [adding, setAdding] = useState(false)
  const set = (k: string, v: string) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })) }
  const params = { ...filters, ...fixed, page, pageSize: 20 }
  const list = useQuery({ queryKey: ['records', resource.key, params], queryFn: () => api.get<Page>(`/${resource.key}${qs(params)}`) })
  const columns = resource.fields.filter((f) => f.type !== 'json' && f.type !== 'text' && !(f.name in fixed)).slice(0, 6)
  const shownFilters = resource.filters.filter((k) => FILTERS[k] && !(k in fixed) && meta.data?.some((r) => r.key === FILTERS[k][0]))
  const statuses = resource.workflow ? WORKFLOW_STATUSES : resource.fields.some((f) => f.name === 'status') ? ['ACTIVE', 'INACTIVE'] : []
  return (
    <Card title={resource.title} actions={resource.can.create && <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-3.5" />Add {resource.singular.toLowerCase()}</Button>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="field !w-56" placeholder="Search" aria-label="Search" value={filters.q ?? ''} onChange={(e) => set('q', e.target.value)} />
        {statuses.length > 0 && <select aria-label="Status" className="field !w-auto" value={filters.status ?? ''} onChange={(e) => set('status', e.target.value)}><option value="">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>}
        {shownFilters.map((k) => <LookupFilter key={k} name={k} value={filters[k] ?? ''} onChange={(v) => set(k, v)} />)}
        {resource.hasDate && (['from', 'to'] as const).map((k) => <label key={k} className="flex items-center gap-1 text-xs text-slate-500">{label(k)}<input type="date" className="field !w-auto" value={filters[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></label>)}
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorNote error={list.error} /> : !list.data?.data.length ? <Empty /> : <>
        <Table head={[...columns.map((f) => f.label), ...(resource.workflow ? ['Record status'] : []), '']}>
          {list.data.data.map((row) => (
            <tr key={row.id}>{columns.map((f) => <td key={f.name}>{cell(f, row)}</td>)}{resource.workflow && <td><Badge value={row.status} /></td>}
              <td className="text-right"><Link className="font-medium text-brand hover:underline" href={`/r/${resource.key}/${row.id}`}>Open</Link></td></tr>
          ))}
        </Table>
        <Pager {...list.data.meta} onPage={setPage} />
      </>}
      <Dialog title={`Add ${resource.singular.toLowerCase()}`} open={adding} onClose={() => setAdding(false)}>
        <RecordForm resource={resource} preset={fixed} onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />
      </Dialog>
    </Card>
  )
}
