'use client'
import { useState, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Dialog, ErrorNote } from './ui'

/** A button that confirms (and optionally collects a reason) before running an action. */
export function Ask({ text, title, note, reason, variant = 'outline', size, run, done }: { text: ReactNode; title: string; note?: string; reason?: 'required' | 'optional'; variant?: 'primary' | 'outline' | 'danger'; size?: 'sm'; run: (reason: string) => Promise<unknown>; done?: () => void }) {
  const [open, setOpen] = useState(false), [value, setValue] = useState('')
  const cache = useQueryClient()
  const m = useMutation({ mutationFn: () => run(value.trim()), onSuccess: async () => { setOpen(false); setValue(''); done?.(); await cache.invalidateQueries() } })
  return <>
    <Button variant={variant} size={size} onClick={() => { m.reset(); setOpen(true) }}>{text}</Button>
    <Dialog title={title} open={open} onClose={() => setOpen(false)}>
      <div className="space-y-3">
        {note && <p className="text-sm text-slate-600">{note}</p>}
        {reason && <label className="block text-sm">Reason {reason === 'optional' && '(optional)'}<textarea className="field mt-1" rows={3} value={value} onChange={(e) => setValue(e.target.value)} /></label>}
        <ErrorNote error={m.error} />
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant={variant === 'danger' ? 'danger' : 'primary'} disabled={m.isPending || (reason === 'required' && !value.trim())} onClick={() => m.mutate()}>Confirm</Button></div>
      </div>
    </Dialog>
  </>
}
