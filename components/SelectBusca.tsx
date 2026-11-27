'use client'
/**
 * Select com campo de busca embutido; fecha ao clicar fora via listener de mousedown no document.
 */
import { useEffect, useRef, useState } from 'react'

interface Opcao {
  id: number | string
  label: string
}

interface Props {
  opcoes: Opcao[]
  valor: string | null
  onChange: (val: string | null) => void
  placeholder?: string
  className?: string
}

export default function SelectBusca({ opcoes, valor, onChange, placeholder = 'Selecione...', className = '' }: Props) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtradas = busca.trim()
    ? opcoes.filter((o) => o.label.toLowerCase().includes(busca.toLowerCase()))
    : opcoes

  useEffect(() => {
    if (aberto) {
      setBusca('')
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [aberto])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const selecionar = (label: string) => {
    onChange(label || null)
    setAberto(false)
  }

  const limpar = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange(null)
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-1 text-xs px-2 py-1.5 rounded theme-filter-input cursor-pointer min-w-32 text-left"
      >
        <span className={`flex-1 truncate ${valor ? 'theme-text-primary font-mono' : 'theme-text-muted'}`}>
          {valor ?? placeholder}
        </span>
        {valor && (
          <span
            onClick={limpar}
            className="shrink-0 cursor-pointer theme-text-muted hover:theme-text-primary leading-none px-0.5"
            title="Limpar"
          >
            ×
          </span>
        )}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 theme-text-muted">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {aberto && (
        <div className="absolute z-50 mt-1 w-48 rounded-lg shadow-xl theme-modal border theme-border-table overflow-hidden">
          <div className="px-2 pt-2 pb-1">
            <input
              ref={inputRef}
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar..."
              className="w-full text-xs px-2 py-1.5 rounded theme-filter-input"
            />
          </div>
          <div className="max-h-44 overflow-y-auto">
            {filtradas.length === 0 && (
              <p className="text-xs theme-text-muted px-3 py-3 text-center italic">Nenhum resultado.</p>
            )}
            {filtradas.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => selecionar(o.label)}
                className={`w-full text-left px-3 py-2 text-xs font-mono cursor-pointer theme-toggle ${valor === o.label ? 'theme-toggle-btn-active' : 'theme-text-primary'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
