'use client'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'

/**
 * Retorna a lista de CodRecurso que casam com o termo de busca.
 * O backend procura em Nº Ordem, cliente, produto, atividade e estrutura (CM).
 * - null  → sem filtro ativo (campo vazio); a sidebar mostra todos os recursos.
 * - []    → filtro ativo, mas nenhum recurso encontrado.
 */
export function useRecursosPorOrdem(busca: string) {
  const [recursos, setRecursos] = useState<string[] | null>(null)

  useEffect(() => {
    const termo = busca.trim()
    if (!termo) {
      setRecursos(null)
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(() => {
      apiFetch(
        `/lista/prog/recurso?q=${encodeURIComponent(termo)}`,
        { signal: controller.signal },
      )
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('falha'))))
        .then((data: string[]) => setRecursos(data))
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setRecursos([])
        })
    }, 300) // debounce

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [busca])

  return recursos
}
