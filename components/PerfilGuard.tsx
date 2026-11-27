'use client'
/**
 * Guard de acesso por perfil: renderiza children apenas se o usuário tiver um dos perfis
 * permitidos; exibe mensagem de acesso restrito (com botão de retorno) caso contrário.
 */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

interface Props {
  perfis: string[]
  children: React.ReactNode
}

export default function PerfilGuard({ perfis, children }: Props) {
  const { usuario, logado } = useAuth()
  const router = useRouter()
  const [montado, setMontado] = useState(false)

  useEffect(() => setMontado(true), [])

  if (!montado) return null

  if (!logado || !perfis.includes(usuario?.perfil ?? '')) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="text-sm theme-text-primary font-semibold">Acesso restrito</span>
        <span className="text-xs theme-text-muted">
          Você não tem permissão para acessar esta área.
        </span>
        <button
          onClick={() => router.push('/')}
          className="mt-1 px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
        >
          Voltar à programação
        </button>
      </div>
    )
  }

  return <>{children}</>
}
