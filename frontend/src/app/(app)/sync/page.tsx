'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Ask } from '@/components/ask'
import { Badge, Button, Card, Empty, ErrorNote, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { formatDate, label } from '@/lib/utils'
import { api } from '@/services/api'
import { discard, flush, pending, type Op } from '@/services/outbox'
import type { Row } from '@/types'

export default function Sync() {
  const { me, current } = useSession()
  const cache = useQueryClient()
  const [queue, setQueue] = useState<Op[]>([])
  useEffect(() => { const read = () => setQueue(pending(me.user.id)); read(); window.addEventListener('outbox', read); return () => window.removeEventListener('outbox', read) }, [me.user.id])
  const run = useMutation({ mutationFn: () => flush(me.user.id), onSuccess: () => cache.invalidateQueries() })
  const server = useQuery({ queryKey: ['sync'], queryFn: async () => (await api.get<{ data: Row[] }>('/sync')).data })
  const when = (v: string) => formatDate(v, current.location.dateFormat, current.location.timezone, true)
  return <>
    <Card title="Waiting on this device" actions={<Button size="sm" disabled={!queue.length || run.isPending} onClick={() => run.mutate()}>Sync now</Button>}>
      <ErrorNote error={run.error} />
      {!queue.length ? <Empty text="Everything is synchronized" /> : <Table head={['Record type', 'Saved', 'Status', 'Problem', '']}>{queue.map((o) => (
        <tr key={o.idempotencyKey}><td>{label(o.resource)}</td><td>{when(o.savedAt)}</td><td><Badge value={o.status} /></td><td>{o.error ?? '—'}</td>
          <td><Ask size="sm" variant="danger" text="Discard" title="Discard this unsent entry?" run={async () => discard(me.user.id, o.idempotencyKey)} /></td></tr>
      ))}</Table>}
    </Card>
    <Card title="Server synchronization log">
      <ErrorNote error={server.error} />
      {!server.data?.length ? <Empty text="No synchronizations yet" /> : <Table head={['Received', 'User', 'Record type', 'Status', 'Problem']}>{server.data.map((s) => (
        <tr key={s.id}><td>{when(s.updatedAt)}</td><td>{s.user.name}</td><td>{label(s.resource)}</td><td><Badge value={s.status} /></td><td>{s.error ?? '—'}</td></tr>
      ))}</Table>}
    </Card>
  </>
}
