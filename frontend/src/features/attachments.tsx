'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { Button, Card, Empty, ErrorNote, Loading, Table } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { formatDate } from '@/lib/utils'
import { api } from '@/services/api'
import type { Row } from '@/types'

export function Attachments({ owner, id, canUpload }: { owner: 'farmerId' | 'farmId'; id: string; canUpload: boolean }) {
  const { current } = useSession()
  const cache = useQueryClient()
  const list = useQuery({ queryKey: ['attachments', id], queryFn: async () => (await api.get<{ data: Row[] }>(`/attachments?${owner}=${id}`)).data })
  const upload = useMutation({ mutationFn: (file: File) => { const f = new FormData(); f.set(owner, id); f.set('file', file); return api.post('/attachments', f) }, onSuccess: () => cache.invalidateQueries({ queryKey: ['attachments', id] }) })
  const download = useMutation({ mutationFn: (a: Row) => api.download(`/attachments/${a.id}/download`, a.fileName) })
  return (
    <Card title="Documents and photos" actions={canUpload && <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs font-medium"><Upload className="size-3.5" />Upload JPEG, PNG or PDF
      <input type="file" className="sr-only" accept="image/jpeg,image/png,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = '' }} /></label>}>
      <ErrorNote error={list.error ?? upload.error ?? download.error} />
      {list.isLoading ? <Loading /> : !list.data?.length ? <Empty text="No files uploaded" /> : (
        <Table head={['File', 'Reference', 'Uploaded', '']}>{list.data.map((a) => (
          <tr key={a.id}><td>{a.fileName}</td><td className="font-mono text-xs">{a.fileKey}</td><td>{formatDate(a.createdAt, current.location.dateFormat, current.location.timezone, true)}</td>
            <td className="text-right"><Button size="sm" variant="outline" onClick={() => download.mutate(a)}><Download className="size-3.5" />Download</Button></td></tr>
        ))}</Table>
      )}
    </Card>
  )
}
