'use client'
/**
 * Modal de visualização da imagem (somente leitura). Reutilizável em outras telas — sem upload ou edição.
 */
import { useEffect, useState } from 'react'
import { baixarImagem } from '@/lib/baixarImagem'

export default function ImagemModal({
  tipo,
  chave,
  titulo,
  onClose,
}: {
  tipo: 'PA' | 'CM'
  chave: string
  titulo?: string
  onClose: () => void
}) {
  const [semImagem, setSemImagem] = useState(false)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const base = process.env.NEXT_PUBLIC_API_URL
  // cache-bust a cada abertura, para refletir uploads recentes.
  const imgSrc = `${base}/imagem/${tipo}/${chave}/arquivo?t=${Date.now()}`

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-6 theme-modal-overlay"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-full flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table">
          <span className="text-sm font-semibold theme-text-primary">
            {tipo} {titulo ?? chave}
          </span>
          <div className="flex items-center gap-1">
            {!semImagem && (
              <button
                onClick={() => baixarImagem(tipo, chave).catch(() => {})}
                title="Baixar imagem"
                className="p-1 rounded cursor-pointer theme-text-secondary theme-header-btn"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </button>
            )}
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
        </div>

        <div className="flex-1 min-h-64 flex items-center justify-center overflow-auto p-4 theme-modal-overlay">
          {carregando && !semImagem && (
            <span className="text-sm theme-text-muted">Carregando imagem...</span>
          )}

          {semImagem ? (
            <span className="text-sm theme-text-muted">Nenhuma imagem cadastrada.</span>
          ) : (
            <img
              src={imgSrc}
              alt={`${tipo} ${chave}`}
              className={`max-w-full max-h-70vh object-contain ${carregando ? 'hidden' : ''}`}
              onLoad={() => setCarregando(false)}
              onError={() => { setSemImagem(true); setCarregando(false) }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
