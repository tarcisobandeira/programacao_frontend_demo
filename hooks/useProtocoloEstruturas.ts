'use client'
/**
 * Busca todas as ligações protocolo↔estrutura (ProtocoloEstrutura) sob demanda.
 * recarregar() re-dispara o fetch após salvar/excluir uma ligação.
 * Os dados são usados na tela principal para montar o protocoloLigacaoMap.
 */
import { useState, useEffect } from 'react'
import { ProtocoloEstrutura } from '@/types/ProtocoloEstrutura'
import { apiFetch } from '@/lib/mock'

export function useProtocoloEstruturas() {
  const [dados, setDados] = useState<ProtocoloEstrutura[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    apiFetch(`/pe/all`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar ligações')
        return res.json()
      })
      .then((data: ProtocoloEstrutura[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [versao])

  return { dados, loading, error, recarregar: () => setVersao((v) => v + 1) }
}
