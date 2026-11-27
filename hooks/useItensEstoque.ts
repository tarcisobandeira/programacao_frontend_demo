'use client'
/**
 * Busca itens de estoque com paginação e filtro de texto (q).
 * Mesmo padrão de useEstrutura; enabled=false suspende a busca (ex.: modal fechado).
 */
import { useState, useEffect } from 'react'
import { ItensEstoque } from '@/types/ItensEstoque'
import { apiFetch } from '@/lib/mock'

export type ResultadoItensEstoque = {
  itens: ItensEstoque[]
  totalElements: number
  totalPages: number
  loading: boolean
  error: string | null
}

export function useItensEstoque(page: number, size: number, q: string, enabled = true): ResultadoItensEstoque {
  const [itens, setItens] = useState<ItensEstoque[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    setLoading(true)
    setError(null)

    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (q.trim()) params.set('q', q.trim())

    const controller = new AbortController()
    apiFetch(`/lista/itensEstoque?${params}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar itens de estoque')
        return res.json()
      })
      .then((data) => {
        setItens(data.content ?? [])
        setTotalElements(data.totalElements ?? 0)
        setTotalPages(data.totalPages ?? 0)
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })

    return () => controller.abort()
  }, [page, size, q, enabled])

  return { itens, totalElements, totalPages, loading, error }
}
