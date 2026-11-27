'use client'
/**
 * Busca uma vez (sem polling) os dados de programação por metro (visão geral),
 * usados na tela inicial para o resumo agrupado por setor.
 */
import { useState, useEffect } from 'react'
import { ProgMetro } from '@/types/ProgMetro'
import { apiFetch } from '@/lib/mock'

export function useProgMetro() {
  const [dados, setDados] = useState<ProgMetro[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    apiFetch(`/lista/progmetro`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar dados de ProgMetro')
        return res.json()
      })
      .then((data: ProgMetro[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  return { dados, loading, error }
}