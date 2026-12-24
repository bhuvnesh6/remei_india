'use client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '@/services/api'
import { Button, ErrorNote, Notice } from './ui'

export function PasswordForm() {
  const [currentPassword, setCurrent] = useState(''), [newPassword, setNext] = useState('')
  const cache = useQueryClient()
  const m = useMutation({ mutationFn: () => api.post('/auth/change-password', { currentPassword, newPassword }), onSuccess: () => { setCurrent(''); setNext(''); return cache.invalidateQueries({ queryKey: ['me'] }) } })
  return (
    <form className="max-w-sm space-y-3" onSubmit={(e) => { e.preventDefault(); m.mutate() }}>
      <label className="block text-sm">Current password<input className="field mt-1" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrent(e.target.value)} /></label>
      <label className="block text-sm">New password (10+ characters)<input className="field mt-1" type="password" autoComplete="new-password" minLength={10} required value={newPassword} onChange={(e) => setNext(e.target.value)} /></label>
      <ErrorNote error={m.error} />{m.isSuccess && <Notice>Password changed</Notice>}
      <Button type="submit" disabled={m.isPending}>Change password</Button>
    </form>
  )
}
