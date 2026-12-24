'use client'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { Ask } from '@/components/ask'
import { Badge, Card, Empty, ErrorNote, Loading, Pager, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { formatDate, label } from '@/lib/utils'
import { api, qs } from '@/services/api'
import type { Page } from '@/types'

export default function Reviews() {
  const { can, current } = useSession()
  const [status, setStatus] = useState('OPEN'), [page, setPage] = useState(1)
  const q = useQuery({ queryKey: ['reviews', status, page], queryFn: () => api.get<Page>(`/reviews${qs({ status, page })}`) })
  const act = (id: string, action: string) => (comment: string) => api.post(`/reviews/${id}/${action}`, { comment: comment || undefined })
  return (
    <Card title="Review queue" actions={<select aria-label="Status" className="field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>{['OPEN', 'PENDING', 'IN_REVIEW', 'VERIFIED', 'APPROVED', 'CORRECTION_REQUIRED', 'REJECTED', 'FLAGGED', 'RESOLVED'].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>}>
      {q.isLoading ? <Loading /> : q.error ? <ErrorNote error={q.error} /> : !q.data?.data.length ? <Empty text="Nothing waiting" /> : <>
        <Table head={['Record', 'Type', 'Location', 'Submitted by', 'Date', 'Status', 'Reviewer', 'Comment', 'Actions']}>{q.data.data.map((r) => {
          const state = r.record.status
          const mine = r.record.createdById
          return <tr key={r.id}>
            <td><Link className="font-medium text-brand hover:underline" href={`/r/${r.recordType.replace(/_/g, '-')}/${r.recordId}`}>{r.record._label}</Link></td>
            <td>{label(r.recordType)}</td><td>{r.location}</td><td>{r.submittedBy}</td>
            <td className="whitespace-nowrap">{formatDate(r.createdAt, current.location.dateFormat, current.location.timezone, true)}{r.late && <span className="ml-1 text-xs text-red-700">late</span>}</td>
            <td><Badge value={r.status} /></td><td>{r.reviewer ?? '—'}</td><td className="max-w-48">{r.comment ?? '—'}</td>
            <td><span key={mine} className="flex flex-wrap gap-1">
              {['PENDING', 'IN_REVIEW', 'VERIFIED'].includes(r.status) && <>
                {state === 'SUBMITTED' && can('reviews.verify') && <Ask size="sm" text="Claim" title="Take this review?" run={act(r.id, 'claim')} />}
                {['SUBMITTED', 'UNDER_REVIEW'].includes(state) && can('reviews.verify') && <Ask size="sm" variant="primary" text="Verify" title="Verify and lock this record?" reason="optional" run={act(r.id, 'verify')} />}
                {state === 'VERIFIED' && can('reviews.approve') && <Ask size="sm" variant="primary" text="Approve" title="Give final approval?" reason="optional" run={act(r.id, 'approve')} />}
                {can('reviews.reject') && <><Ask size="sm" text="Request correction" title="Request correction" reason="required" run={act(r.id, 'request-correction')} /><Ask size="sm" variant="danger" text="Reject" title="Reject record" reason="required" run={act(r.id, 'reject')} /></>}
              </>}
              {r.status === 'FLAGGED' && can('records.correct') && <Ask size="sm" text="Mark resolved" title="Mark this flag as resolved?" run={act(r.id, 'resolve')} />}
            </span></td>
          </tr>
        })}</Table>
        <Pager {...q.data.meta} onPage={setPage} />
      </>}
    </Card>
  )
}
