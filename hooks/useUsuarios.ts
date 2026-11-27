'use client'
/**
 * Lista todos os usuários (GET /lista/usuario).
 * recarregar() atualiza a lista após criar/editar/(des)ativar um usuário.
 */
import { useEffect, useState } from 'react'
import { Usuario } from '@/types/Usuario'
import { apiFetch } from '@/lib/mock'

export function useUsuarios() {
  const [dados, setDados] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    apiFetch(`/lista/usuario`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar usuários')
        return res.json()
      })
      .then((data: Usuario[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [versao])

  return { dados, loading, error, recarregar: () => setVersao((v) => v + 1) }
}
