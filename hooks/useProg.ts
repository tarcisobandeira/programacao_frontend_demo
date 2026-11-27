'use client'
/**
 * Busca a programação do recurso selecionado em polling de 60s.
 * showLoading=true só na primeira busca (troca de recurso) para não piscar a tabela
 * nas atualizações automáticas em segundo plano.
 */
import { useState, useEffect } from 'react'
import { Prog } from '@/types/Prog'
import { apiFetch } from '@/lib/mock'

export function useProg(codRecurso: string | null) {
  const [dados, setDados] = useState<Prog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!codRecurso) {
      setDados([])
      return
    }

    const controller = new AbortController()

    const buscar = (showLoading: boolean) => {
      if (showLoading) setLoading(true)
      setError(null)

      apiFetch(
        `/lista/prog?codRecurso=${encodeURIComponent(codRecurso)}`,
        { signal: controller.signal },
      )
        .then((res) => {
          if (!res.ok) throw new Error('Falha ao buscar dados de Prog')
          return res.json()
        })
        .then((data: Prog[]) => setDados(data))
        .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => { if (!controller.signal.aborted && showLoading) setLoading(false) })
    }

    buscar(true)
    const intervalo = setInterval(() => buscar(false), 60_000)

    return () => {
      controller.abort()
      clearInterval(intervalo)
    }
  }, [codRecurso])

  return { dados, loading, error }
}
