'use client'
import { useEffect, useState } from 'react'
import { Cores } from '@/types/Cores'
import { apiFetch } from '@/lib/mock'

/**
 * Busca a lista de cores de uma estrutura (CM). Só dispara quando codEstrutura
 * é informado (ex.: ao abrir o modal), evitando uma requisição por linha.
 */
export function useCores(codEstrutura: string | null) {
  const [dados, setDados] = useState<Cores[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!codEstrutura) {
      setDados([])
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError(null)

    apiFetch(
      `/lista/cores?codEstrutura=${encodeURIComponent(codEstrutura)}`,
      { signal: controller.signal },
    )
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha ao buscar as cores'))))
      .then((data: Cores[]) => setDados(data))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [codEstrutura])

  return { dados, loading, error }
}
