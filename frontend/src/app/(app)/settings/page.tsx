'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button, Card, ErrorNote, Loading, Notice } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { label } from '@/lib/utils'
import { api } from '@/services/api'
import type { Row } from '@/types'

const PROFILE = [['name', 'Name'], ['countryCode', 'Country code'], ['currencyCode', 'Currency code'], ['timezone', 'Timezone'], ['defaultLanguage', 'Default language'], ['dateFormat', 'Date format']]
const GEO = ['states', 'districts', 'blocks', 'villages', 'zones', 'grower-groups']
const MODULES = ['households', 'bank_accounts', 'field_visits', 'training', 'certification', 'compliance']

export default function Settings() {
  const { can } = useSession()
  const cache = useQueryClient()
  const q = useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<{ data: { location: Row; settings: Row } }>('/settings')).data })
  const [profile, setProfile] = useState<Row>({}), [geo, setGeo] = useState<Row>({}), [disabled, setDisabled] = useState<string[]>([]), [days, setDays] = useState('')
  useEffect(() => {
    if (!q.data) return
    setProfile(Object.fromEntries(PROFILE.map(([k]) => [k, q.data.location[k]])))
    setGeo(q.data.settings.geoLabels ?? {}); setDisabled(q.data.settings.disabledModules ?? []); setDays(String(q.data.settings.submissionDeadlineDays ?? ''))
  }, [q.data])
  const save = useMutation({ mutationFn: () => api.patch('/settings', { profile, settings: { geoLabels: Object.fromEntries(Object.entries(geo).filter(([, v]) => v)), disabledModules: disabled, submissionDeadlineDays: days ? Number(days) : null } }), onSuccess: () => cache.invalidateQueries() })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorNote error={q.error} />
  const edit = can('settings.manage')
  return <>
    <Card title="Location profile"><div className="grid gap-3 text-sm sm:grid-cols-3">{PROFILE.map(([k, title]) => <label key={k}>{title}<input className="field mt-1" disabled={!edit} value={profile[k] ?? ''} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} /></label>)}</div></Card>
    <Card title="Geographic terminology"><div className="grid gap-3 text-sm sm:grid-cols-3">{GEO.map((k) => <label key={k}>{label(k)}<input className="field mt-1" disabled={!edit} placeholder={label(k)} value={geo[k] ?? ''} onChange={(e) => setGeo({ ...geo, [k]: e.target.value })} /></label>)}</div></Card>
    <Card title="Modules and workflow">
      <div className="flex flex-wrap gap-4 text-sm">{MODULES.map((m) => <label key={m} className="flex gap-1.5"><input type="checkbox" disabled={!edit} checked={!disabled.includes(m)} onChange={(e) => setDisabled(e.target.checked ? disabled.filter((x) => x !== m) : [...disabled, m])} />{label(m)}</label>)}</div>
      <label className="mt-3 block text-sm">Submission deadline in days after entry (blank = no deadline)<input type="number" min={1} max={365} className="field mt-1 !w-32" disabled={!edit} value={days} onChange={(e) => setDays(e.target.value)} /></label>
    </Card>
    <ErrorNote error={save.error} />{save.isSuccess && <Notice>Settings saved</Notice>}
    {edit && <Button onClick={() => save.mutate()} disabled={save.isPending}>Save settings</Button>}
    <Card title="Master data and account"><div className="flex flex-wrap gap-4 text-sm text-brand">
      <Link href="/r/crops">Crops and inputs</Link><Link href="/r/states">Geography</Link><Link href="/r/grower-groups">Grower groups</Link><Link href="/roles">Roles and permissions</Link><Link href="/account">Change password</Link></div></Card>
  </>
}
