import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export const cn = (...v: ClassValue[]) => twMerge(clsx(v))
export const label = (s: string) => s.replace(/[_-]/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())
export function formatDate(v: string | null | undefined, format = 'DD-MM-YYYY', timeZone = 'UTC', time = false) {
  if (!v) return '—'
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(v)).map((x) => [x.type, x.value]))
  const d = format.replace('DD', p.day).replace('MM', p.month).replace('YYYY', p.year)
  return time ? `${d} ${p.hour}:${p.minute}` : d
}
