'use client'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Ask } from '@/components/ask'
import { Badge, Button, Card, Empty, ErrorNote, Loading, Table } from '@/components/ui'
import { Attachments } from '@/features/attachments'
import { RecordForm } from '@/features/record-form'
import { RecordList, useValue } from '@/features/record-list'
import { useMeta, useSession } from '@/hooks/session'
import { cn, formatDate, label } from '@/lib/utils'
import { api } from '@/services/api'
import type { Field, Row } from '@/types'

function Reveal({ path }: { path: string }) {
  const [value, setValue] = useState<string>(), [error, setError] = useState<unknown>()
  if (value) return <code className="ml-2">{value}</code>
  return <><Button size="sm" variant="ghost" className="ml-2" onClick={() => api.post(path).then((r) => setValue(r.data ?? '—')).catch(setError)}>Show (logged)</Button><ErrorNote error={error} /></>
}

export default function RecordPage() {
  const { resource: key, id } = useParams<{ resource: string; id: string }>()
  const router = useRouter()
  const { current, can } = useSession()
  const meta = useMeta(), cell = useValue()
  const [editing, setEditing] = useState(false), [tab, setTab] = useState('details')
  const record = useQuery({ queryKey: ['record', key, id], queryFn: () => api.get<{ data: Row; history: Row[] }>(`/${key}/${id}`) })
  if (meta.isLoading || record.isLoading) return <Loading />
  if (record.error || meta.error) return <ErrorNote error={record.error ?? meta.error} />
  const resource = meta.data!.find((r) => r.key === key)!
  const row = record.data!.data, history = record.data!.history
  const tabs = resource.children.flatMap((c) => { const r = meta.data!.find((x) => x.key === c.resource); return r ? [{ ...c, meta: r }] : [] })
  const owner = key === 'farmers' ? 'farmerId' : key === 'farms' ? 'farmId' : null
  const locked = !!row.lockedAt
  const inReview = ['SUBMITTED', 'UNDER_REVIEW'].includes(row.status)
  const editable = resource.workflow ? !locked && (inReview ? can('records.correct') : resource.can.update) : resource.can.update
  const post = (action: string, body?: object) => api.post(`/${key}/${id}/${action}`, body)
  const revealable = (f: Field) => f.type === 'secret' && row[`${f.name}Masked`] && can('bank_accounts.reveal')

  return <>
    <Link href={`/r/${key}`} className="text-sm text-brand hover:underline">← {resource.title}</Link>
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="mr-auto text-lg font-semibold">{row._label} {resource.workflow && <Badge value={row.status} />} {locked && <span className="text-xs text-slate-500">(locked)</span>}</h2>
      {editable && !editing && <Button variant="outline" onClick={() => { setTab('details'); setEditing(true) }}>Edit</Button>}
      {resource.can.submit && ['DRAFT', 'CORRECTION_REQUIRED', 'REJECTED'].includes(row.status) && <Ask variant="primary" text="Submit for verification" title="Submit this record?" run={() => post('submit')} />}
      {resource.workflow && locked && can('records.unlock') && <Ask text="Unlock" title="Unlock record" reason="required" note="The record returns to 'Correction required' and must be verified and approved again." run={(reason) => post('unlock', { reason })} />}
      {resource.workflow && can('records.flag') && <Ask text="Flag for correction" title="Send to MIS for correction" reason="required" run={(reason) => post('flag', { reason })} />}
      {resource.workflow && row.status === 'DRAFT' && resource.can.update && <Ask variant="danger" text="Delete draft" title="Delete this draft?" run={() => api.delete(`/${key}/${id}`)} done={() => router.push(`/r/${key}`)} />}
      {key === 'crop-seasons' && can('seasons.approve') && !row.approvedAt && <Ask variant="primary" text="Approve season" title="Approve this crop season?" run={() => post('approve')} />}
      {key === 'crop-seasons' && can('seasons.approve') && !row.closedAt && <Ask variant="danger" text="Close season" title="Close season" reason="optional" note="Every cultivation record in this season will be locked." run={(reason) => post('close', { reason })} />}
    </div>
    {key === 'crop-seasons' && <p className="text-sm text-slate-600">{row.approvedAt ? 'Approved' : 'Awaiting Admin approval'}{row.closedAt ? ' · Closed' : ''}</p>}
    {(tabs.length > 0 || owner) && <nav className="flex flex-wrap gap-1">{[['details', 'Details'], ...tabs.map((t) => [t.resource, t.meta.title]), ...(owner ? [['files', 'Documents']] : [])].map(([k, title]) => (
      <button key={k} onClick={() => setTab(k)} className={cn('rounded-md px-3 py-1.5 text-sm', tab === k ? 'bg-ink text-white' : 'border border-line bg-white')}>{title}</button>
    ))}</nav>}
    {tab === 'details' && <>
      <Card title={editing ? `Edit ${resource.singular.toLowerCase()}` : 'Details'}>
        {editing ? <RecordForm resource={resource} row={row} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} /> : (
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">{resource.fields.map((f) => (
            <div key={f.name}><dt className="text-xs uppercase text-slate-500">{f.label}</dt><dd className="break-words">{cell(f, row)}{revealable(f) && <Reveal path={`/${key}/${id}/reveal`} />}</dd></div>
          ))}</dl>
        )}
      </Card>
      {resource.workflow && <Card title="Status history">{history.length ? <Table head={['When', 'Status', 'By', 'Reason']}>{history.map((h) => (
        <tr key={h.id}><td>{formatDate(h.createdAt, current.location.dateFormat, current.location.timezone, true)}</td><td><Badge value={h.toStatus} /></td><td>{h.changedBy}</td><td>{h.reason ?? '—'}</td></tr>
      ))}</Table> : <Empty text="No history" />}</Card>}
    </>}
    {tabs.map((t) => tab === t.resource && <RecordList key={t.resource} resource={t.meta} fixed={{ [t.fk]: id }} />)}
    {tab === 'files' && owner && <Attachments owner={owner} id={id} canUpload={resource.can.update} />}
    <p className="text-xs text-slate-400">Created {formatDate(row.createdAt, current.location.dateFormat, current.location.timezone, true)} · {label(resource.singular)} ID {row.id}</p>
  </>
}
