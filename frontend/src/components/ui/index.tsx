'use client'
/** Small shadcn/ui-style primitives (copied-in components, no runtime UI library). */
import { cva, type VariantProps } from 'class-variance-authority'
import { AlertCircle, Inbox, Loader2 } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn, label } from '@/lib/utils'

const button = cva('inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium px-3 py-2 disabled:opacity-50 disabled:pointer-events-none', {
  variants: { variant: { primary: 'bg-brand text-white hover:bg-brand-dark', outline: 'border border-line bg-white hover:bg-surface', ghost: 'hover:bg-surface', danger: 'bg-red-700 text-white hover:bg-red-800' }, size: { md: '', sm: 'px-2 py-1 text-xs' } },
  defaultVariants: { variant: 'primary', size: 'md' },
})
export function Button({ className, variant, size, type = 'button', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>) {
  return <button type={type} className={cn(button({ variant, size }), className)} {...p} />
}
export const Card = ({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('rounded-lg border border-line bg-white shadow-sm', className)}>
    {(title || actions) && <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2><div className="flex flex-wrap gap-2">{actions}</div></header>}
    <div className="p-4">{children}</div>
  </section>
)
const tones: Record<string, string> = { APPROVED: 'bg-green-100 text-green-800', ACTIVE: 'bg-green-100 text-green-800', APPLIED: 'bg-green-100 text-green-800', VERIFIED: 'bg-emerald-50 text-emerald-700', SUBMITTED: 'bg-blue-50 text-blue-700', UNDER_REVIEW: 'bg-blue-50 text-blue-700', PENDING: 'bg-blue-50 text-blue-700',
  CORRECTION_REQUIRED: 'bg-amber-100 text-amber-800', FLAGGED: 'bg-amber-100 text-amber-800', CONFLICT: 'bg-amber-100 text-amber-800', REJECTED: 'bg-red-100 text-red-800', FAILED: 'bg-red-100 text-red-800', LOCKED: 'bg-slate-200 text-slate-700' }
export const Badge = ({ value }: { value: string }) => <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', tones[value] ?? 'bg-slate-100 text-slate-700')}>{label(value)}</span>
export const Table = ({ head, children }: { head: ReactNode[]; children: ReactNode }) => (
  <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-line text-xs uppercase text-slate-500">{head.map((h, i) => <th key={i} className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}</tr></thead>
    <tbody className="[&_td]:px-3 [&_td]:py-2 [&_tr]:border-b [&_tr]:border-line">{children}</tbody></table></div>
)
export const Loading = () => <p className="flex items-center gap-2 p-4 text-sm text-slate-500"><Loader2 className="size-4 animate-spin" /> Loading…</p>
export const Empty = ({ text = 'No records yet' }: { text?: string }) => <p className="flex flex-col items-center gap-2 p-8 text-sm text-slate-500"><Inbox className="size-6" />{text}</p>
export const ErrorNote = ({ error }: { error: unknown }) => error ? <p role="alert" className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"><AlertCircle className="size-4 shrink-0" />{(error as Error).message}</p> : null
export const Notice = ({ children }: { children: ReactNode }) => <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{children}</p>
export const Pager = ({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) => (
  <div className="flex items-center justify-between pt-3 text-sm text-slate-500"><span>{total} record{total === 1 ? '' : 's'}</span>
    <span className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>Page {page} of {Math.max(1, Math.ceil(total / pageSize))}<Button size="sm" variant="outline" disabled={page * pageSize >= total} onClick={() => onPage(page + 1)}>Next</Button></span></div>
)
export function Dialog({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close() }, [open])
  return <dialog ref={ref} onClose={onClose} className="m-auto w-[min(32rem,92vw)] rounded-lg border border-line p-5 backdrop:bg-black/40"><h2 className="mb-3 font-semibold">{title}</h2>{open && children}</dialog>
}
