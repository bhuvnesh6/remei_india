'use client'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Empty, ErrorNote, Loading } from '@/components/ui'
import { LookupFilter } from '@/features/record-list'
import { label } from '@/lib/utils'
import { api, qs } from '@/services/api'

const METRICS: [string, string][] = [['farmers', 'Farmers'], ['activeFarmers', 'Active farmers'], ['farms', 'Farms'], ['plots', 'Plots'], ['growerGroups', 'Grower groups'], ['villages', 'Villages'], ['zones', 'Zones'], ['cultivatedAreaHa', 'Cultivated area (ha)'],
  ['activeSeasons', 'Active crop seasons'], ['pendingSubmissions', 'Pending submissions'], ['verifiedRecords', 'Verified records'], ['fieldVisits', 'Field visits'], ['trainingSessions', 'Training sessions'], ['estimates', 'Crop estimates'], ['production', 'Production records']]
const CHARTS: [string, string][] = [['registrations', 'Farmer registrations by month'], ['farmersByZone', 'Farmers by zone'], ['cropDistribution', 'Plot seasons by crop'], ['areaByCrop', 'Cultivated area by crop (ha)'], ['recordStatus', 'Submission and verification status'], ['officerActivity', 'Field officer entries'], ['certification', 'Certification status']]

export default function Dashboard() {
  const [f, setF] = useState<Record<string, string>>({})
  const set = (k: string) => (v: string) => setF((x) => ({ ...x, [k]: v }))
  const q = useQuery({ queryKey: ['dashboard', f], queryFn: async () => (await api.get(`/dashboard/summary${qs(f)}`)).data })
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <LookupFilter name="zoneId" value={f.zoneId ?? ''} onChange={set('zoneId')} />
      <LookupFilter name="seasonId" value={f.seasonId ?? ''} onChange={set('seasonId')} />
      {['from', 'to'].map((k) => <label key={k} className="flex items-center gap-1 text-xs text-slate-500">{label(k)}<input type="date" className="field !w-auto" value={f[k] ?? ''} onChange={(e) => set(k)(e.target.value)} /></label>)}
    </div>
    {q.isLoading ? <Loading /> : q.error ? <ErrorNote error={q.error} /> : <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">{METRICS.filter(([k]) => q.data.metrics[k] != null).map(([k, title]) => (
        <div key={k} className="rounded-lg border border-line bg-white p-3 shadow-sm"><p className="text-xs text-slate-500">{title}</p><p className="text-2xl font-semibold tabular-nums">{q.data.metrics[k]}</p></div>
      ))}</div>
      <div className="grid gap-4 lg:grid-cols-2">{CHARTS.map(([k, title]) => {
        const data = (q.data.charts[k] as { name: string; value: number }[]).map((d) => ({ ...d, name: k === 'recordStatus' || k === 'certification' ? label(d.name) : d.name }))
        return <Card key={k} title={title}>{!data.length ? <Empty text="No data for these filters" /> : (
          <ResponsiveContainer width="100%" height={240}><BarChart data={data}><CartesianGrid vertical={false} stroke="#e4e7ec" /><XAxis dataKey="name" fontSize={11} tickLine={false} /><YAxis fontSize={11} allowDecimals={false} width={40} /><Tooltip /><Bar dataKey="value" name="Total" fill="#2f6b4f" radius={[4, 4, 0, 0]} maxBarSize={48} /></BarChart></ResponsiveContainer>
        )}</Card>
      })}</div>
    </>}
  </>
}
