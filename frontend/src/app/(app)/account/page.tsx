'use client'
import { PasswordForm } from '@/components/password-form'
import { Card } from '@/components/ui'
import { useSession } from '@/hooks/session'
export default function Account() {
  const { me, current } = useSession()
  return <><Card title="Profile"><p className="text-sm">{me.user.name} · {me.user.email}<br />{current.role.name} at {current.location.name}</p></Card><Card title="Change password"><PasswordForm /></Card></>
}
