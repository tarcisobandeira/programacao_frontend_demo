'use client'
/**
 * Wrapper da sidebar para desktop: modo "rail" (recolhível) com botão ‹/›. Oculta nas rotas /imagens e /protocolo.
 */
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import Sidebar from '@/components/Sidebar'

const Chevron = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points={dir === 'left' ? '15 18 9 12 15 6' : '9 18 15 12 9 6'} />
  </svg>
)

export default function SidebarArea() {
  const pathname = usePathname()
  const [recolhido, setRecolhido] = useState(false)

  if (pathname === '/imagens' || pathname.startsWith('/imagem') || pathname === '/protocolo' || pathname.startsWith('/protocolo/')) return null

  return (
    <div
      className={`hidden md:flex flex-col border-r theme-sidebar transition-all duration-200 ${
        recolhido ? 'w-14' : 'w-56'
      }`}
    >
      <div className="flex items-center px-2 py-2">
        <button
          onClick={() => setRecolhido((v) => !v)}
          title={recolhido ? 'Expandir' : 'Recolher'}
          className="ml-auto p-1 rounded cursor-pointer theme-text-secondary theme-header-btn"
        >
          <Chevron dir={recolhido ? 'right' : 'left'} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Sidebar compacto={recolhido} onSelect={() => setRecolhido(true)} />
      </div>
    </div>
  )
}
