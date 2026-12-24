'use client'
import { createContext, useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api'
import type { Me, Membership, Resource } from '@/types'

export const SessionContext = createContext<{ me: Me; current: Membership } | null>(null)
export function useSession() {
  const s = useContext(SessionContext)!
  return { ...s, can: (p: string) => s.current.permissions.includes(p) }
}
export function useMeta() {
  const { current } = useSession()
  return useQuery({ queryKey: ['meta', current.location.id], queryFn: async () => (await api.get<{ data: Resource[] }>('/meta')).data, staleTime: 60_000 })
}
