'use client'
/**
 * Listagem horizontal de recursos em chips para mobile (substitui a sidebar).
 */
import { useRouter, usePathname } from 'next/navigation'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { useRecurso } from '@/context/RecursoContext'

export default function MobileRecursoSelect() {
  const { dados } = useCodRecurso()
  const router = useRouter()
  const pathname = usePathname()
  const { selectedRecurso, setSelectedRecurso } = useRecurso()

  const chip = 'shrink-0 px-3 py-1 rounded-full text-xs whitespace-nowrap cursor-pointer transition-colors'

  return (
    <div className="md:hidden flex items-center gap-2 overflow-x-auto px-3 py-2 border-b theme-filter-bar">
      {dados.map((item) => {
        const r = item.CodRecurso
        const ativo = selectedRecurso?.toLowerCase() === r.toLowerCase()
        return (
          <button
            key={r}
            onClick={() => {
              setSelectedRecurso(r.toUpperCase())
              router.replace(pathname + '?r=' + encodeURIComponent(r.toLowerCase()))
            }}
            className={`${chip} ${ativo ? 'theme-toggle-btn-active' : 'theme-text-secondary theme-toggle'}`}
          >
            {r}
          </button>
        )
      })}
    </div>
  )
}
