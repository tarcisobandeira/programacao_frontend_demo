'use client'
/**
 * Carrega todos os empenhos (materiais por processo) em polling de 60s e expõe
 * um Map chaveEmpenho → Empenho[] para as colunas Cód. Item e Material da tabela principal.
 * chaveEmpenho e normAtiv são exportados para uso no cruzamento com a programação.
 */
import { useEffect, useMemo, useState } from 'react'
import { Empenho } from '@/types/Empenho'
import { apiFetch } from '@/lib/mock'

export type EmpenhoMap = Map<string, Empenho[]>

// Normaliza a atividade (codAtiv/codAtivUso): compara como número quando possível
// (evita divergência tipo "01" x 1 x "1"); senão, texto aparado.
const normAtiv = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) && String(v).trim() !== '' ? String(n) : String(v ?? '').trim()
}

// Chave do mapa de empenho: numOrdem + codAtivUso (mesma info do codAtiv).
export const chaveEmpenho = (numOrdem: unknown, codAtivUso: unknown) =>
  `${String(numOrdem ?? '').trim()}|${normAtiv(codAtivUso)}`

/**
 * Carrega TODOS os empenhos de uma vez (lista/empenho = findAll) e monta um
 * mapa chaveEmpenho -> materiais. É "uso atual" (tabela enxuta), então 1
 * requisição cobre a tela toda; atualiza a cada 60s, como prog/log.
 */
export function useEmpenhos(enabled = true) {
  const [dados, setDados] = useState<Empenho[]>([])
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
      apiFetch(`/lista/empenho`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha ao buscar o empenho'))))
        .then((data: Empenho[]) => setDados(data))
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

  // Agrupa por numOrdem + codAtivUso (pode haver vários materiais por processo).
  const mapa = useMemo<EmpenhoMap>(() => {
    const m: EmpenhoMap = new Map()
    for (const e of dados) {
      const k = chaveEmpenho(e.numOrdem, e.codAtivUso)
      const arr = m.get(k)
      if (arr) arr.push(e)
      else m.set(k, [e])
    }
    return m
  }, [dados])

  return { mapa, dados, loading, error }
}
