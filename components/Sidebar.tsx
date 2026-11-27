'use client'
/**
 * Sidebar de navegação por recurso: lista recursos agrupados por setor, com suporte a filtro por ordem e modo compacto (rail).
 */
import { useRouter, usePathname } from 'next/navigation'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { useRecursosPorOrdem } from '@/hooks/useRecursosPorOrdem'
import { useRecurso } from '@/context/RecursoContext'

const SECTOR_NAMES: Record<string, string> = {
  '01-IMP': 'Impressoras',
  '02-LAM': 'Laminadoras',
  '03-REB': 'Rebobinadeiras',
}

export default function Sidebar({
  compacto = false,
  onSelect,
}: {
  compacto?: boolean
  onSelect?: () => void
} = {}) {
  const { dados, loading, error } = useCodRecurso()
  const { filtroNumOrdem, selectedRecurso, setSelectedRecurso } = useRecurso()
  const router = useRouter()
  const pathname = usePathname()
  const recursosComOrdem = useRecursosPorOrdem(filtroNumOrdem)

  // Quando há filtro ativo, só os recursos que contêm a ordem ficam habilitados.
  const filtroAtivo = recursosComOrdem !== null
  const temOrdem = (recurso: string) =>
    !filtroAtivo || recursosComOrdem!.includes(recurso)

  const grupos = dados.reduce<Record<string, string[]>>((acc, item) => {
    if (!acc[item.CodSetor]) acc[item.CodSetor] = []
    acc[item.CodSetor].push(item.CodRecurso)
    return acc
  }, {})

  return (
    <aside className="flex flex-col theme-sidebar-content">
      <nav className="">
        {loading && (
          <p className="text-xs px-4 py-2 theme-text-muted">Carregando...</p>
        )}
        {error && (
          <p className="text-red-400 text-xs px-4 py-2">Erro: {error}</p>
        )}

        {Object.entries(grupos).map(([setor, recursos], sIdx) => {
          return (
            <div key={setor}>
              {sIdx > 0 && <div className="mx-4 my-1" />}

              {!compacto && (
                <div className="w-full flex items-center px-4 py-1.5 mt-1 text-xs font-semibold uppercase tracking-widest theme-text-muted">
                  <span>{SECTOR_NAMES[setor] ?? setor}</span>
                </div>
              )}

              {recursos.map((recurso) => {
                const habilitado = temOrdem(recurso)
                const estado =
                  selectedRecurso?.toLowerCase() === recurso.toLowerCase()
                    ? 'theme-sidebar-item-active'
                    : filtroAtivo && habilitado
                      ? 'theme-sidebar-item-match'
                      : 'theme-sidebar-item-inactive'
                // No modo compacto (rail), recursos cujo texto contém "REB" aparecem por
                // extenso (fonte menor); os demais, abreviados.
                const ehReb = recurso.toUpperCase().includes('REB')
                const layout = compacto
                  ? ehReb
                    ? 'text-center px-1 py-2 font-mono text-xs leading-tight break-all'
                    : 'text-center px-1 py-2 font-mono text-sm'
                  : 'text-left pl-6 pr-4 py-2 text-sm'
                const texto = compacto && !ehReb
                  ? recurso.replace(/[^A-Za-z0-9]/g, '').slice(0, 3)
                  : recurso
                return habilitado ? (
                  <button
                    key={recurso}
                    onClick={() => {
                      setSelectedRecurso(recurso.toUpperCase())
                      router.replace(pathname + '?r=' + encodeURIComponent(recurso.toLowerCase()))
                      onSelect?.()
                    }}
                    title={recurso}
                    className={`block w-full transition-colors border-l-2 cursor-pointer ${layout} ${estado}`}
                  >
                    {texto}
                  </button>
                ) : (
                  <span
                    key={recurso}
                    title={recurso}
                    className={`block w-full transition-colors border-l-2 ${layout} cursor-not-allowed opacity-40 ${estado}`}
                  >
                    {texto}
                  </span>
                )
              })}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
