'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button, ErrorNote, Notice } from '@/components/ui'
import { useSession } from '@/hooks/session'
import { label } from '@/lib/utils'
import { api, ApiError, qs, store } from '@/services/api'
import { enqueue } from '@/services/outbox'
import type { Field, Resource, Row } from '@/types'

/** Options are cached so officers can still pick villages and farmers while offline. */
function useOptions(ref: string, q: string) {
  const { current } = useSession()
  const key = `remei:options:${current.location.id}:${ref}`
  return useQuery({
    queryKey: ['lookup', ref, q],
    queryFn: async () => {
      try {
        const data = (await api.get<{ data: { id: string; label: string }[] }>(`/lookup/${ref}${qs({ q })}`)).data
        if (!q) store.set(key, data)
        return data
      } catch (e) {
        if (e instanceof ApiError) throw e
        return store.get<{ id: string; label: string }[]>(key, []).filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
      }
    },
  })
}
function RefSelect({ field, value, onChange, current }: { field: Field; value: string; onChange: (v: string) => void; current?: string }) {
  const [q, setQ] = useState('')
  const options = useOptions(field.ref!, q).data ?? []
  return (
    <span className="flex gap-2">
      {(options.length >= 200 || q) && <input className="field !w-32" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />}
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{field.defaultSelf ? 'Me' : 'Select…'}</option>
        {value && !options.some((o) => o.id === value) && <option value={value}>{current ?? 'Selected record'}</option>}
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </span>
  )
}

const isInt = (f: Field) => f.type === 'int'
function toInput(f: Field, v: any) {
  if (v == null) return f.type === 'bool' ? true : ''
  if (f.type === 'date') return String(v).slice(0, 10)
  if (f.type === 'datetime') { const d = new Date(v); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
  if (f.type === 'json') return JSON.stringify(v, null, 2)
  if (f.type === 'bool') return Boolean(v)
  return String(v)
}
function fromInput(f: Field, v: any): unknown {
  if (f.type === 'bool') return v
  if (v === '') return null
  if (f.type === 'int' || f.type === 'decimal') return Number(v)
  if (f.type === 'datetime') return new Date(v).toISOString()
  if (f.type === 'json') return JSON.parse(v)
  return v
}
function schemaFor(fields: Field[], editing: boolean) {
  return z.object(Object.fromEntries(fields.map((f) => {
    if (f.type === 'bool') return [f.name, z.boolean()]
    const required = f.required && !(editing && f.type === 'secret')
    return [f.name, z.string().superRefine((v, ctx) => {
      const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
      if (!v.trim()) { if (required) fail('Required'); return }
      if ((f.type === 'int' || f.type === 'decimal') && (Number.isNaN(Number(v)) || (isInt(f) && !Number.isInteger(Number(v))))) fail(isInt(f) ? 'Enter a whole number' : 'Enter a number')
      if (f.type === 'json') { try { const j = JSON.parse(v); if (typeof j !== 'object' || Array.isArray(j)) fail('Enter a JSON object') } catch { fail('Invalid JSON') } }
    })]
  })))
}

export function RecordForm({ resource, row, preset, onSaved, onCancel }: { resource: Resource; row?: Row; preset?: Record<string, string>; onSaved: (row?: Row) => void; onCancel: () => void }) {
  const { me, can } = useSession()
  const cache = useQueryClient()
  const [error, setError] = useState<unknown>(), [queued, setQueued] = useState(false)
  const editing = !!row
  const needsReason = editing && resource.workflow && can('records.correct') && (row.createdById !== me.user.id || ['SUBMITTED', 'UNDER_REVIEW'].includes(row.status))
  const [reason, setReason] = useState('')
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<Record<string, any>>({
    resolver: zodResolver(schemaFor(resource.fields, editing)),
    defaultValues: Object.fromEntries(resource.fields.map((f) => [f.name, f.type === 'secret' ? '' : toInput(f, row ? row[f.name] : preset?.[f.name] ?? (f.name === 'status' ? 'ACTIVE' : undefined))])),
  })
  // Sensitive values are never written to the browser, so bank records cannot be captured offline.
  const offlineCapable = !editing && resource.workflow && can('sync.use') && resource.key !== 'bank-accounts'

  const submit = handleSubmit(async (values) => {
    setError(undefined)
    const data: Record<string, unknown> = {}
    for (const f of resource.fields) {
      if (editing && !dirtyFields[f.name]) continue
      if (f.type === 'secret' && !values[f.name]) continue
      const v = fromInput(f, values[f.name])
      if (!editing && (v === null || v === '')) continue
      data[f.name] = v
    }
    try {
      const res = editing
        ? await api.patch<{ data: Row }>(`/${resource.key}/${row.id}`, { ...data, ...(resource.workflow ? { version: row.version } : {}), ...(reason ? { reason } : {}) })
        : await api.post<{ data: Row }>(`/${resource.key}`, data)
      await cache.invalidateQueries()
      onSaved(res.data)
    } catch (e) {
      if (!(e instanceof ApiError) && offlineCapable) {
        for (const f of resource.fields) if (f.type === 'secret') delete data[f.name]
        enqueue(me.user.id, resource.key, data); setQueued(true)
      } else setError(e)
    }
  })

  if (queued) return <div className="space-y-3"><Notice>Saved on this device. It will sync when you are back online.</Notice><Button onClick={() => onSaved()}>Close</Button></div>
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {resource.fields.map((f) => (
          <label key={f.name} className={f.type === 'text' || f.type === 'json' ? 'text-sm sm:col-span-2' : 'text-sm'}>
            <span>{f.label}{f.required && !(editing && f.type === 'secret') && <span className="text-red-700"> *</span>}</span>
            <span className="mt-1 block">
              {f.type === 'ref' ? <RefSelect field={f} value={watch(f.name)} current={row?.[`${f.name.replace(/Id$/, '')}Label`]} onChange={(v) => setValue(f.name, v, { shouldDirty: true, shouldValidate: true })} />
                : f.type === 'enum' ? <select className="field" {...register(f.name)}><option value="">Select…</option>{f.options!.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select>
                : f.type === 'text' || f.type === 'json' ? <textarea className="field" rows={f.type === 'json' ? 4 : 3} {...register(f.name)} />
                : f.type === 'bool' ? <input type="checkbox" className="size-4" {...register(f.name)} />
                : <input className="field" autoComplete="off" type={f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : f.type === 'int' || f.type === 'decimal' ? 'number' : 'text'} step={f.type === 'decimal' ? 'any' : undefined}
                    placeholder={editing && f.type === 'secret' ? 'Leave blank to keep current' : undefined} {...register(f.name)} />}
            </span>
            <span className="text-xs text-red-700">{errors[f.name]?.message as string}</span>
          </label>
        ))}
      </div>
      {needsReason && <label className="block text-sm">Reason for correction <span className="text-red-700">*</span><textarea className="field mt-1" value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
      <ErrorNote error={error} />
      <div className="flex gap-2"><Button type="submit" disabled={isSubmitting || (needsReason && !reason.trim())}>Save</Button><Button variant="outline" onClick={onCancel}>Cancel</Button></div>
    </form>
  )
}
