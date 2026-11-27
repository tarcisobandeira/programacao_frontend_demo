'use client'
/**
 * Modal de histórico de alterações de datas de uma ordem (numOrdem + recurso).
 */
import { useEffect } from 'react'
import moment from 'moment'
import { LogUpdate } from '@/types/LogUpdate'
import { fmtDataHora, direcao, isSentinela } from '@/hooks/useAlteracoes'

moment.locale('pt-br')

const SetaDirecao = ({ log }: { log: LogUpdate }) => {
  const dir = direcao(log)
  if (dir === 'antecipou') return <span className="text-red-500" title="Antecipou">↑</span>
  if (dir === 'adiou') return <span className="text-green-500" title="Adiou">↓</span>
  return <span className="theme-text-muted">→</span>
}

export default function AlteracoesModal({
  numOrdem,
  recurso,
  historico,
  onClose,
}: {
  numOrdem: string
  recurso: string
  historico: LogUpdate[]
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Remove as alterações que envolvem o valor sentinela (01/01/2000).
  const linhas = historico.filter(
    (log) => !isSentinela(log.valorAnterior) && !isSentinela(log.valorNovo),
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
            {recurso} — Ordem {numOrdem}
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
          <table className="text-xs w-full theme-table">
            <thead>
              <tr>
                <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">Alteração</th>
                <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">#</th>
                <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">De</th>
                <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead"></th>
                <th className="px-3 py-2 text-center border font-medium whitespace-nowrap theme-thead">Para</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((log, idx) => (
                <tr key={log.idLog} className={idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                  <td className="px-3 py-2 border whitespace-nowrap text-center theme-border-table">{fmtDataHora(log.dataHora)}</td>
                  <td className="px-3 py-2 border whitespace-nowrap text-center font-mono theme-border-table">{linhas.length - idx}</td>
                  <td className="px-3 py-2 border whitespace-nowrap text-center theme-border-table">{fmtDataHora(log.valorAnterior)}</td>
                  <td className="px-3 py-2 border whitespace-nowrap text-center theme-border-table"><SetaDirecao log={log} /></td>
                  <td className="px-3 py-2 border whitespace-nowrap text-center theme-border-table">{fmtDataHora(log.valorNovo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
