'use client'
/**
 * Busca o log de alterações do recurso selecionado em polling de 60s.
 * Consumido por useAlteracoes, que agrupa as entradas por numOrdem para o
 * indicador de seta e o modal de histórico na tabela principal.
 */
import { useState, useEffect } from 'react'
import { LogUpdate } from '@/types/LogUpdate'
import { apiFetch } from '@/lib/mock'

export function useLog(recurso: string | null) {
  const [dados, setDados] = useState<LogUpdate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!recurso) {
      setDados([])
      return
    }

    const controller = new AbortController()

    const buscar = (showLoading: boolean) => {
      if (showLoading) setLoading(true)
      setError(null)

      apiFetch(
        `/lista/log?recurso=${encodeURIComponent(recurso)}`,
        { signal: controller.signal },
      )
        .then((res) => {
          if (!res.ok) throw new Error('Falha ao buscar dados de Log')
          return res.json()
        })
        .then((data: LogUpdate[]) => setDados(data))
        .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => { if (!controller.signal.aborted && showLoading) setLoading(false) })
    }

    buscar(true)
    const intervalo = setInterval(() => buscar(false), 60_000)

    return () => {
      controller.abort()
      clearInterval(intervalo)
    }
  }, [recurso])

  return { dados, loading, error }
}
