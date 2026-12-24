'use client'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Empty, ErrorNote, Loading } from '@/components/ui'
import { NAV } from '@/config/nav'
import { RecordList } from '@/features/record-list'
import { useMeta } from '@/hooks/session'
import { cn } from '@/lib/utils'

export default function ResourcePage() {
  const { resource: key } = useParams<{ resource: string }>()
  const meta = useMeta()
  if (meta.isLoading) return <Loading />
  if (meta.error) return <ErrorNote error={meta.error} />
  const resource = meta.data!.find((r) => r.key === key)
  if (!resource) return <Empty text="This module is not available to you" />
  const tabs = (NAV.find((n) => n.resources?.includes(key))?.resources ?? []).flatMap((k) => meta.data!.find((r) => r.key === k) ?? [])
  return <>
    {tabs.length > 1 && <nav className="flex flex-wrap gap-1">{tabs.map((t) => <Link key={t.key} href={`/r/${t.key}`} className={cn('rounded-md px-3 py-1.5 text-sm', t.key === key ? 'bg-ink text-white' : 'border border-line bg-white')}>{t.title}</Link>)}</nav>}
    <RecordList key={key} resource={resource} />
  </>
}
