'use client'
/**
 * Aviso flutuante do modo demo: aparece sempre que a página tenta gravar algo
 * (POST/PUT/DELETE via apiFetch), lembrando que nada é salvo de verdade.
 */
import { useEffect, useState } from 'react'
import { EVENTO_ESCRITA_DEMO, IS_DEMO } from '@/lib/mock'

const DURACAO_MS = 4000

export default function DemoAviso() {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    if (!IS_DEMO) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const mostrar = () => {
      setVisivel(true)
      clearTimeout(timer)
      timer = setTimeout(() => setVisivel(false), DURACAO_MS)
    }
    window.addEventListener(EVENTO_ESCRITA_DEMO, mostrar)
    return () => {
      window.removeEventListener(EVENTO_ESCRITA_DEMO, mostrar)
      clearTimeout(timer)
    }
  }, [])

  if (!visivel) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-100 flex items-start gap-2 max-w-sm px-4 py-3 rounded-md border shadow-lg text-xs theme-modal theme-border-table print:hidden"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-amber-500">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <div className="flex-1">
        <div className="font-semibold theme-text-primary">Modo demo</div>
        <div className="theme-text-secondary">As alterações não são salvas.</div>
      </div>
      <button
        onClick={() => setVisivel(false)}
        title="Fechar"
        className="shrink-0 cursor-pointer theme-text-muted"
      >
        ✕
      </button>
    </div>
  )
}
