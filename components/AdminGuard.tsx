'use client'
/**
 * Atalho para PerfilGuard restrito ao perfil ADMIN.
 */
import PerfilGuard from './PerfilGuard'

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  return <PerfilGuard perfis={['ADMIN']}>{children}</PerfilGuard>
}
