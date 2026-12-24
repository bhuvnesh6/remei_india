'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button, Card, ErrorNote, Loading } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { api } from '@/services/api'
import type { Row } from '@/types'

export default function Roles() {
  const { me } = useSession()
  const cache = useQueryClient()
  const roles = useQuery({ queryKey: ['roles'], queryFn: async () => (await api.get<{ data: Row[] }>('/roles')).data })
  const perms = useQuery({ queryKey: ['permissions'], queryFn: async () => (await api.get<{ data: string[] }>('/permissions')).data })
  const [draft, setDraft] = useState<Record<string, string[]>>({})
  const save = useMutation({ mutationFn: (key: string) => api.put(`/roles/${key}/permissions`, { permissions: draft[key] }), onSuccess: () => { setDraft({}); return cache.invalidateQueries() } })
  if (roles.isLoading || perms.isLoading) return <Loading />
  if (roles.error || perms.error) return <ErrorNote error={roles.error ?? perms.error} />
  const editable = me.user.isPlatformAdmin
  return <>
    <p className="text-sm text-slate-600">Roles apply to every location. {editable ? 'You can change their permissions.' : 'Only a platform administrator can change them.'}</p>
    <ErrorNote error={save.error} />
    {roles.data!.map((r) => {
      const have = draft[r.key] ?? r.permissions
      return <Card key={r.key} title={`${r.name} · ${r.accessLevel} · ${r.scope === 'ASSIGNED' ? 'Assigned area only' : 'Whole location'}`} actions={draft[r.key] && <Button size="sm" onClick={() => save.mutate(r.key)}>Save</Button>}>
        <details><summary className="cursor-pointer text-sm">{r.description} ({have.length} permissions)</summary>
          <div className="mt-2 grid gap-1 text-xs sm:grid-cols-3 lg:grid-cols-4">{perms.data!.map((p) => (
            <label key={p} className="flex gap-1.5"><input type="checkbox" disabled={!editable} checked={have.includes(p)} onChange={(e) => setDraft({ ...draft, [r.key]: e.target.checked ? [...have, p] : have.filter((x: string) => x !== p) })} />{p}</label>
          ))}</div>
        </details>
      </Card>
    })}
  </>
}
