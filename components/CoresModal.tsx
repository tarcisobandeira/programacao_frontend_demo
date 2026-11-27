'use client'
/**
 * Modal com a lista de cores de uma estrutura (CM). Busca sob demanda pela chave codEstrutura.
 */
import { useEffect, useMemo } from 'react'
import { useCores } from '@/hooks/useCores'

export default function CoresModal({
  codEstrutura,
  titulo,
  onClose,
}: {
  codEstrutura: string
  titulo?: string
  onClose: () => void
}) {
  const { dados, loading, error } = useCores(codEstrutura)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const linhas = useMemo(
    () => [...dados].sort((a, b) => (a.sequencia ?? 0) - (b.sequencia ?? 0)),
    [dados],
  )

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-6 theme-modal-overlay"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-full flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table">
          <span className="text-sm font-semibold theme-text-primary">
            Cores — {titulo ?? codEstrutura}
          </span>
          <button
            onClick={onClose}
            title="Fechar"
            className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="overflow-auto">
          {loading && (
            <div className="px-4 py-6 text-center text-sm theme-text-muted">Carregando...</div>
          )}
          {error && (
            <div className="px-4 py-6 text-center text-sm text-red-400">Erro: {error}</div>
          )}
          {!loading && !error && linhas.length === 0 && (
            <div className="px-4 py-6 text-center text-sm theme-text-muted">
              Nenhuma cor cadastrada.
            </div>
          )}

          {!loading && !error && linhas.length > 0 && (
            <table className="text-xs w-full theme-table">
              <thead>
                <tr>
                  <th className="w-16 px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">Seq.</th>
                  <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">Material</th>
                  <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">Observações</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((cor, idx) => (
                  <tr key={cor.id} className={idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                    <td className="px-3 py-2 border text-center font-mono theme-border-table">
                      {cor.sequencia ?? idx + 1}
                    </td>
                    <td className="px-3 py-2 border theme-border-table" title={cor.descMaterial}>
                      {cor.descMaterial || <span className="theme-text-muted">—</span>}
                    </td>
                    <td className="px-3 py-2 border theme-border-table" title={cor.observacoes}>
                      {cor.observacoes || <span className="theme-text-muted">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
