'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Sprout } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button, ErrorNote } from '@/components/ui'
import { api } from '@/services/api'

const schema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Enter your password') })
export default function Login() {
  const router = useRouter(), cache = useQueryClient()
  const [error, setError] = useState<unknown>()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const submit = handleSubmit(async (v) => {
    setError(undefined)
    try { await api.post('/auth/login', v); cache.clear(); router.replace('/') } catch (e) { setError(e) }
  })
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg border border-line bg-white p-6 shadow-sm">
        <h1 className="flex items-center gap-2 text-lg font-semibold"><Sprout className="size-6 text-brand" />Remei Management</h1>
        <label className="block text-sm">Email<input className="field mt-1" type="email" autoComplete="username" {...register('email')} /><span className="text-xs text-red-700">{errors.email?.message}</span></label>
        <label className="block text-sm">Password<input className="field mt-1" type="password" autoComplete="current-password" {...register('password')} /><span className="text-xs text-red-700">{errors.password?.message}</span></label>
        <ErrorNote error={error} />
        <Button type="submit" className="w-full" disabled={isSubmitting}>Sign in</Button>
        <p className="text-xs text-slate-500">Forgot your password? Ask your location admin to reset it.</p>
      </form>
    </main>
  )
}
