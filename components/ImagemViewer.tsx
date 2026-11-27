'use client'
/**
 * Visualizador de imagem em tela cheia com zoom e pan (mouse + pinch). Usado na coluna PA.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { baixarImagem } from '@/lib/baixarImagem'

const MIN = 1
const MAX = 8

export default function ImagemViewer({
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
  const [scale, setScale] = useState(1)
  const [tx, setTx] = useState(0)
  const [ty, setTy] = useState(0)

  const areaRef = useRef<HTMLDivElement>(null)
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchDist = useRef(0)

  const base = process.env.NEXT_PUBLIC_API_URL
  const srcRef = useRef(`${base}/imagem/${tipo}/${chave}/arquivo?t=${Date.now()}`)

  const reset = useCallback(() => { setScale(1); setTx(0); setTy(0) }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const clamp = (s: number) => Math.min(MAX, Math.max(MIN, s))

  // Zoom mantendo o ponto sob o cursor/dedo fixo.
  const zoomEm = useCallback((fator: number, cx: number, cy: number) => {
    setScale((s) => {
      const ns = clamp(s * fator)
      const rel = ns / s
      setTx((t) => cx - (cx - t) * rel)
      setTy((t) => cy - (cy - t) * rel)
      return ns
    })
  }, [])

  const centro = (clientX: number, clientY: number) => {
    const r = areaRef.current!.getBoundingClientRect()
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 }
  }

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const { x, y } = centro(e.clientX, e.clientY)
    zoomEm(e.deltaY < 0 ? 1.15 : 1 / 1.15, x, y)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.current.size === 2) {
      // pinch → zoom no ponto médio dos dois dedos
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDist.current > 0) {
        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2
        const { x, y } = centro(midX, midY)
        zoomEm(dist / pinchDist.current, x, y)
      }
      pinchDist.current = dist
    } else if (pointers.current.size === 1 && scale > 1) {
      // arrasta para deslocar (só faz sentido com zoom)
      setTx((t) => t + (e.clientX - prev.x))
      setTy((t) => t + (e.clientY - prev.y))
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinchDist.current = 0
  }

  const btn = 'w-9 h-9 flex items-center justify-center rounded-md text-white bg-black/50 hover:bg-black/70 transition-colors cursor-pointer'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90">
      {/* Barra superior */}
      <div className="flex items-center gap-2 px-4 py-2 text-white shrink-0">
        <div className="flex flex-col leading-tight min-w-0">
          {titulo && <span className="text-sm font-semibold truncate">{titulo}</span>}
          <span className={titulo ? 'text-xs text-white/60 truncate' : 'text-sm font-semibold truncate'}>
            {tipo} {chave}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => zoomEm(1 / 1.3, 0, 0)} title="Diminuir zoom" className={btn}>−</button>
          <button onClick={() => zoomEm(1.3, 0, 0)} title="Aumentar zoom" className={btn}>+</button>
          <button onClick={reset} title="Redefinir" className={`${btn} text-xs`}>1:1</button>
          {!semImagem && (
            <button onClick={() => baixarImagem(tipo, chave).catch(() => {})} title="Baixar imagem" className={btn}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
          )}
          <button onClick={onClose} title="Fechar (Esc)" className={btn}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Área da imagem */}
      <div
        ref={areaRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={reset}
        className="flex-1 overflow-hidden flex items-center justify-center touch-none select-none"
        style={{ cursor: scale > 1 ? 'grab' : 'default' }}
      >
        {carregando && !semImagem && (
          <span className="text-sm text-white/70">Carregando imagem...</span>
        )}
        {semImagem ? (
          <span className="text-sm text-white/70">Nenhuma imagem cadastrada.</span>
        ) : (
          <img
            src={srcRef.current}
            alt={`${tipo} ${chave}`}
            draggable={false}
            onLoad={() => setCarregando(false)}
            onError={() => { setSemImagem(true); setCarregando(false) }}
            style={{
              transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
              transformOrigin: 'center',
              transition: pointers.current.size ? 'none' : 'transform 0.05s',
            }}
            className={`max-w-full max-h-full object-contain ${carregando ? 'hidden' : ''}`}
          />
        )}
      </div>
    </div>
  )
}
