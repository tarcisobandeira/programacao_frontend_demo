'use client'
/**
 * Carrega todos os componentes (PAs por codEstrutura) em polling de 60s e expõe
 * um Map codEstrutura → Componente[] para a coluna PA da tabela principal.
 */
import { useEffect, useMemo, useState } from 'react'
import { Componente } from '@/types/Componente'
import { apiFetch } from '@/lib/mock'

export type ComponenteMap = Map<string, Componente[]>

export function useComponentes(enabled = true) {
  const [dados, setDados] = useState<Componente[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) {
      setDados([])
      return
    }

    const controller = new AbortController()

    const buscar = (showLoading: boolean) => {
      if (showLoading) setLoading(true)
      setError(null)
      apiFetch(`/componente/all`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha ao buscar componentes'))))
        .then((data: Componente[]) => setDados(data))
        .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => { if (!controller.signal.aborted && showLoading) setLoading(false) })
    }

    buscar(true)
    const intervalo = setInterval(() => buscar(false), 60_000)

    return () => {
      controller.abort()
      clearInterval(intervalo)
    }
  }, [enabled])

  const mapa = useMemo<ComponenteMap>(() => {
    const m: ComponenteMap = new Map()
    for (const c of dados) {
      const k = String(c.codEstrutura ?? '').trim()
      if (!k) continue
      const arr = m.get(k)
      if (arr) arr.push(c)
      else m.set(k, [c])
    }
    return m
  }, [dados])

  return { mapa, dados, loading, error }
}
