'use client'
/**
 * Modal de nova ligação protocolo↔estrutura: busca protocolo e seleciona uma ou mais estruturas (Cód. Estrutura).
 */
import { useState, useEffect } from 'react'
import { apiFetch } from '@/lib/mock'
import { Protocolo } from '@/types/Protocolo'
import { Estrutura } from '@/types/Estrutura'
import { useEstrutura } from '@/hooks/useEstrutura'

const XIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)

interface Props {
  protocolos: Protocolo[]
  onClose: () => void
  onSalvo: () => void
}

export default function ProtocoloEstruturasModal({ protocolos, onClose, onSalvo }: Props) {
  const [protocoloParaAdd, setProtocoloParaAdd] = useState<Protocolo | null>(null)
  const [estruturasParaAdd, setEstruturasParaAdd] = useState<Estrutura[]>([])
  const [buscaProtocolo, setBuscaProtocolo] = useState('')
  const [buscaEstrutura, setBuscaEstrutura] = useState('')
  const [page, setPage] = useState(0)
  const [salvando, setSalvando] = useState(false)
  const [focoBusca, setFocoBusca] = useState(false)

  const { itens: estruturas, totalPages, loading: loadingEst } = useEstrutura(page, 7, buscaEstrutura)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const protocolosFiltrados = buscaProtocolo.trim()
    ? protocolos.filter((p) =>
        p.nome?.toLowerCase().includes(buscaProtocolo.toLowerCase()) ||
        p.codRecurso?.toLowerCase().includes(buscaProtocolo.toLowerCase()) ||
        p.codAtiv?.toLowerCase().includes(buscaProtocolo.toLowerCase())
      )
    : protocolos

  const toggleEstrutura = (e: Estrutura) => {
    setEstruturasParaAdd((prev) =>
      prev.some((s) => s.codEstrutura === e.codEstrutura)
        ? prev.filter((s) => s.codEstrutura !== e.codEstrutura)
        : [...prev, e]
    )
  }

  const salvar = async () => {
    if (!protocoloParaAdd || estruturasParaAdd.length === 0) return
    setSalvando(true)
    try {
      for (const est of estruturasParaAdd) {
        const res = await apiFetch(`/pe/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ p: { id: protocoloParaAdd.id }, e: { codEstrutura: est.codEstrutura } }),
        })
        if (!res.ok) throw new Error()
      }
      onSalvo()
    } catch {
      // silent
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="rounded-lg shadow-xl theme-modal overflow-hidden flex flex-col"
        style={{ height: '55vh', width: '60%' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table shrink-0">
          <span className="text-sm font-semibold theme-text-primary">Nova ligação</span>
          <button onClick={onClose} className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn">
            <XIcon />
          </button>
        </div>

        {/* Zona 1 — Protocolo (topo, largura total) */}
        <div className="shrink-0 border-b theme-border-table px-4 py-2 flex items-center gap-3 relative">
          <span className="text-xs font-medium theme-text-secondary whitespace-nowrap">Protocolo</span>
          {protocoloParaAdd ? (
            <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded theme-toggle-btn-active">
              {protocoloParaAdd.nome ?? protocoloParaAdd.codRecurso}
              <button onClick={() => setProtocoloParaAdd(null)} className="cursor-pointer theme-header-btn">
                <XIcon />
              </button>
            </span>
          ) : (
            <div className="relative flex-1">
              <input
                type="text"
                value={buscaProtocolo}
                onChange={(e) => setBuscaProtocolo(e.target.value)}
                onFocus={() => setFocoBusca(true)}
                onBlur={() => setTimeout(() => setFocoBusca(false), 150)}
                placeholder="Buscar protocolo..."
                className="text-xs px-2 py-1 rounded theme-filter-input w-full"
              />
              {focoBusca && protocolosFiltrados.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-20 mt-1 rounded border theme-border-table theme-modal shadow-lg max-h-40 overflow-y-auto">
                  {protocolosFiltrados.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); setProtocoloParaAdd(p); setBuscaProtocolo('') }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer text-left theme-toggle border-b theme-border-table last:border-b-0"
                    >
                      <span className="font-medium theme-text-primary whitespace-nowrap">{p.nome ?? '—'}</span>
                      <span className="theme-text-muted whitespace-nowrap">{p.codRecurso}</span>
                      {p.codAtiv && <span className="theme-text-muted whitespace-nowrap">· {p.codAtiv}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zonas 2 e 3 — lado a lado */}
        <div className="flex-1 min-h-0 flex overflow-hidden">

          {/* Zona 2 — Lista de Cód. Estrutura (esquerda) */}
          <div className="flex-1 min-w-0 flex flex-col border-r theme-border-table">
            <div className="px-3 py-2 border-b theme-border-table shrink-0">
              <input
                type="text"
                value={buscaEstrutura}
                onChange={(e) => { setBuscaEstrutura(e.target.value); setPage(0) }}
                placeholder="Buscar Cód. Estrutura..."
                className="text-xs px-2 py-1.5 rounded theme-filter-input w-full"
              />
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              {loadingEst && <p className="text-xs theme-text-muted px-3 py-2">Carregando...</p>}
              {!loadingEst && estruturas.map((e) => {
                const selecionada = estruturasParaAdd.some((s) => s.codEstrutura === e.codEstrutura)
                return (
                  <button
                    key={e.codEstrutura}
                    onClick={() => toggleEstrutura(e)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs cursor-pointer text-left border-b theme-border-table ${selecionada ? 'theme-toggle-btn-active' : 'theme-toggle'}`}
                  >
                    <span className="font-mono font-medium theme-text-primary whitespace-nowrap">{e.codEstrutura}</span>
                    <span className="theme-text-muted truncate flex-1">{e.descricao}</span>
                    {selecionada && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                )
              })}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-3 py-2 border-t theme-border-table shrink-0">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                >← Ant</button>
                <span className="text-xs theme-text-muted">{page + 1} / {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                >Próx →</button>
              </div>
            )}
          </div>

          {/* Zona 3 — Selecionados (direita) */}
          <div className="w-48 flex flex-col shrink-0">
            <div className="px-3 py-2 border-b theme-border-table shrink-0 flex items-center justify-between">
              <span className="text-xs font-medium theme-text-secondary">Selecionados</span>
              {estruturasParaAdd.length > 0 && (
                <span className="text-xs theme-text-muted">{estruturasParaAdd.length}</span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              {estruturasParaAdd.length === 0 && (
                <p className="text-xs theme-text-muted px-3 py-3">Nenhum.</p>
              )}
              {estruturasParaAdd.filter((e) =>
                !buscaEstrutura.trim() || e.codEstrutura.toLowerCase().includes(buscaEstrutura.toLowerCase())
              ).map((e) => (
                <div key={e.codEstrutura} className="flex items-center gap-1 px-3 py-2 border-b theme-border-table">
                  <span className="text-xs font-mono theme-text-primary flex-1 truncate">{e.codEstrutura}</span>
                  <button onClick={() => toggleEstrutura(e)} className="cursor-pointer theme-text-muted theme-header-btn shrink-0">
                    <XIcon />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-4 py-3 border-t theme-border-table shrink-0">
          <button
            onClick={onClose}
            disabled={salvando}
            className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            onClick={salvar}
            disabled={!protocoloParaAdd || estruturasParaAdd.length === 0 || salvando}
            className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {salvando ? 'Salvando...' : `Salvar${estruturasParaAdd.length > 1 ? ` (${estruturasParaAdd.length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
