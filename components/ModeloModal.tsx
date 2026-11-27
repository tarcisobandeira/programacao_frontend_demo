'use client'
/**
 * Modal de criação/edição de modelo de protocolo: colunas, linhas padrão por máquina e obrigatoriedade.
 */
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { createPortal } from 'react-dom'
import { useAuth } from '@/context/AuthContext'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { Modelo } from '@/types/Modelo'
import { localISOString } from '@/lib/formatarData'

const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)
const UpIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15" />
  </svg>
)
const DownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)

function gerarId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

type TipoColuna = 'texto' | 'numero'

interface Coluna {
  id: string
  nome: string
  tipo: TipoColuna
}

interface LinhaTemplate { label: string; codRecursos?: string[]; obrigatorio?: boolean }

interface CorpoModelo {
  colunas: Coluna[]
  linhas: LinhaTemplate[]
}

function parseCorpor(corpo: string | null): CorpoModelo {
  if (!corpo) return { colunas: [], linhas: [] }
  try {
    const parsed = JSON.parse(corpo)
    const colunas: Coluna[] = (parsed.colunas ?? []).map((c: any, ci: number) =>
      typeof c === 'string'
        ? { id: `col-${ci}`, nome: c, tipo: 'texto' as TipoColuna }
        : { id: c.id ?? `col-${ci}`, nome: c.nome ?? '', tipo: c.tipo ?? 'texto' }
    )
    const linhas: LinhaTemplate[] = (parsed.linhas ?? []).map(
      (l: { label: string; codRecurso?: string; codRecursos?: string[]; obrigatorio?: boolean }) => ({
        label: l.label,
        codRecursos: l.codRecursos ?? (l.codRecurso ? [l.codRecurso] : undefined),
        ...(l.obrigatorio ? { obrigatorio: true } : {}),
      })
    )
    return { colunas, linhas }
  } catch { return { colunas: [], linhas: [] } }
}

export default function ModeloModal({
  modelo,
  onClose,
  onSalvo,
}: {
  modelo: Modelo | null   // null = criar; preenchido = editar
  onClose: () => void
  onSalvo: () => void
}) {
  const { usuario } = useAuth()
  const { dados: recursos } = useCodRecurso()
  const editando = modelo !== null
  const inicial = parseCorpor(modelo?.corpo ?? null)

  const [nome,     setNome]     = useState(modelo?.nome ?? '')
  const [colunas,  setColunas]  = useState<Coluna[]>(inicial.colunas.length ? inicial.colunas : [{ id: gerarId(), nome: '', tipo: 'texto' }])
  const [linhas,   setLinhas]   = useState<LinhaTemplate[]>(inicial.linhas.map((l) => ({ label: l.label, codRecursos: l.codRecursos, ...(l.obrigatorio ? { obrigatorio: true } : {}) })))
  const [carregando, setCarregando] = useState(false)
  const [erro,     setErro]     = useState<string | null>(null)
  const [dropdownAberto, setDropdownAberto] = useState<number | null>(null)
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const setColunaNome = (i: number, nome: string) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, nome } : c))
  const setColunaTipo = (i: number, tipo: TipoColuna) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, tipo } : c))
  const addColuna    = () => setColunas((prev) => [...prev, { id: gerarId(), nome: '', tipo: 'texto' }])

  const addColunaEFocar = () => {
    addColuna()
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>('.coluna-nome-input')
      inputs[inputs.length - 1]?.focus()
    }, 0)
  }
  const removeColuna = (i: number) => setColunas((prev) => prev.filter((_, j) => j !== i))
  const moveColuna   = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= colunas.length) return
    setColunas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
  }

  const setLinhaLabel = (i: number, v: string) => setLinhas((prev) => prev.map((l, j) => j === i ? { ...l, label: v } : l))
  const toggleLinhaRecurso = (i: number, cod: string) => {
    setLinhas((prev) => prev.map((l, j) => {
      if (j !== i) return l
      const atual = l.codRecursos ?? []
      const nova = atual.includes(cod) ? atual.filter((c) => c !== cod) : [...atual, cod]
      return { ...l, codRecursos: nova.length ? nova : undefined }
    }))
  }
  const clearLinhaRecursos = (i: number) =>
    setLinhas((prev) => prev.map((l, j) => j === i ? { ...l, codRecursos: undefined } : l))
  const abrirDropdownLinha = (i: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setDropdownPos({ top: rect.bottom + 2, left: rect.left })
    setDropdownAberto(dropdownAberto === i ? null : i)
  }
  const toggleLinhaObrigatorio = (i: number) =>
    setLinhas((prev) => prev.map((l, j) => j === i ? { ...l, obrigatorio: !l.obrigatorio } : l))
  const addLinha = () => setLinhas((prev) => [...prev, { label: '' }])

  const addLinhaEFocar = () => {
    addLinha()
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>('.linha-label-input')
      inputs[inputs.length - 1]?.focus()
    }, 0)
  }
  const removeLinha     = (i: number) => setLinhas((prev) => prev.filter((_, j) => j !== i))
  const moveLinha       = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= linhas.length) return
    setLinhas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
  }

  const colunasValidas = colunas.filter((c) => c.nome.trim())
  const podeSalvar = !!nome.trim() && colunasValidas.length >= 1

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    setCarregando(true)
    try {
      const corpo: CorpoModelo = {
        colunas: colunasValidas.map((c) => ({ id: c.id, nome: c.nome.trim(), tipo: c.tipo })),
        linhas: linhas
          .filter((l) => l.label.trim())
          .map((l) => ({ label: l.label.trim(), ...(l.codRecursos?.length ? { codRecursos: l.codRecursos } : {}), ...(l.obrigatorio ? { obrigatorio: true } : {}) })),
      }
      const url = editando
        ? `/modelo/update/${modelo!.id}`
        : `/modelo/save`
      const body: Record<string, unknown> = editando
        ? {
            id: modelo!.id,
            nome: nome.trim(),
            corpo: JSON.stringify(corpo),
            alteradoPor: usuario?.login,
            alteradoEm: localISOString(),
            ativo: modelo!.ativo ?? 1,
          }
        : {
            nome: nome.trim(),
            corpo: JSON.stringify(corpo),
            criadoPor: usuario?.login,
            criadoEm: localISOString(),
          }
      const res = await apiFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      onSalvo()
      onClose()
    } catch {
      setErro('Não foi possível salvar o modelo. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay">
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-3/5 flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal max-h-dvh"
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table shrink-0">
          <span className="text-sm font-semibold theme-text-primary">
            {editando ? `Editar modelo — ${modelo!.nome}` : 'Novo modelo'}
          </span>
          <button type="button" onClick={onClose} title="Fechar"
            className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn">
            <XIcon />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex flex-col gap-4 p-4 overflow-y-auto">

          {/* Nome */}
          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Nome do modelo</span>
            <input
              type="text" value={nome} onChange={(e) => setNome(e.target.value)}
              autoFocus required placeholder="Ex.: Compactação"
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            />
          </label>

          {/* Colunas + Linhas padrão lado a lado */}
          <div className="flex gap-4">

          {/* Colunas */}
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <span className="text-xs font-medium theme-text-secondary">Colunas</span>
            <div className="flex flex-col gap-1">
              {colunas.map((col, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="text-xs theme-text-muted w-5 text-right shrink-0">{i + 1}.</span>
                  <input
                    type="text" value={col.nome} onChange={(e) => setColunaNome(i, e.target.value)}
                    placeholder={i === 0 ? 'Ex.: Variáveis (label da linha)' : `Ex.: Coluna ${i + 1}`}
                    className="coluna-nome-input flex-1 text-xs px-2 py-1.5 rounded theme-filter-input"
                    onKeyDown={i === 0 && i === colunas.length - 1
                      ? (e) => { if (e.key === 'Tab') { e.preventDefault(); addColunaEFocar() } }
                      : undefined}
                  />
                  {i === 0
                    ? <span className="text-xs px-1.5 py-1.5 rounded theme-text-muted shrink-0 w-20">Texto</span>
                    : <select
                        value={col.tipo}
                        onChange={(e) => setColunaTipo(i, e.target.value as TipoColuna)}
                        title="Tipo do valor"
                        className="text-xs px-1.5 py-1.5 rounded theme-filter-input cursor-pointer shrink-0 w-20"
                        onKeyDown={i === colunas.length - 1
                          ? (e) => { if (e.key === 'Tab') { e.preventDefault(); addColunaEFocar() } }
                          : undefined}
                      >
                        <option value="texto">Texto</option>
                        <option value="numero">Número</option>
                      </select>
                  }
                  <button type="button" onClick={() => moveColuna(i, -1)} disabled={i === 0}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30">
                    <UpIcon />
                  </button>
                  <button type="button" onClick={() => moveColuna(i, 1)} disabled={i === colunas.length - 1}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30">
                    <DownIcon />
                  </button>
                  <button type="button" onClick={() => removeColuna(i)} disabled={colunas.length === 1}
                    className="p-1 rounded cursor-pointer text-red-400 theme-header-btn disabled:opacity-30">
                    <XIcon />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={addColuna}
                className="text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary">
                + Coluna
              </button>
              <p className="text-xs theme-text-muted">A 1ª coluna é o label da linha; as demais são os valores.</p>
            </div>
          </div>

          {/* Linhas padrão */}
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <span className="text-xs font-medium theme-text-secondary">Linhas padrão</span>
            {linhas.length === 0 && (
              <p className="text-xs theme-text-muted">Nenhuma linha padrão. Adicione para pré-preencher o protocolo.</p>
            )}
            <div className="flex flex-col gap-1">
              {linhas.map((ln, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="text-xs theme-text-muted w-5 text-right shrink-0">{i + 1}.</span>
                  <input
                    type="text" value={ln.label} onChange={(e) => setLinhaLabel(i, e.target.value)}
                    placeholder="Ex.: EIXO 1 - Pistão 1"
                    className="linha-label-input flex-1 text-xs px-2 py-1.5 rounded theme-filter-input"
                  />
                  <button
                    type="button"
                    title="Máquinas (opcional)"
                    onClick={(e) => abrirDropdownLinha(i, e)}
                    className="text-xs px-1.5 py-1.5 rounded theme-filter-input cursor-pointer shrink-0 max-w-28 truncate text-left"
                  >
                    {!ln.codRecursos?.length
                      ? 'Todos'
                      : ln.codRecursos.length === 1
                        ? ln.codRecursos[0]
                        : `${ln.codRecursos.length} máq.`}
                  </button>
                  <button type="button" onClick={() => moveLinha(i, -1)} disabled={i === 0}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30">
                    <UpIcon />
                  </button>
                  <button type="button" onClick={() => moveLinha(i, 1)} disabled={i === linhas.length - 1}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30">
                    <DownIcon />
                  </button>
                  <label title="Obrigatório" className="flex items-center gap-1 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ln.obrigatorio ?? false}
                      onChange={() => toggleLinhaObrigatorio(i)}
                      className="cursor-pointer"
                    />
                    <span className="text-xs theme-text-muted">Obrig.</span>
                  </label>
                  <button type="button" onClick={() => removeLinha(i)}
                    className="p-1 rounded cursor-pointer text-red-400 theme-header-btn">
                    <XIcon />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addLinha}
              className="text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary self-start">
              + Linha
            </button>
          </div>{/* fim Linhas padrão */}

          </div>{/* fim flex-row */}

          {erro && <span className="text-xs text-red-500">{erro}</span>}
        </div>

        {/* Rodapé */}
        <div className="px-4 py-3 border-t theme-border-table shrink-0">
          <button
            type="submit"
            disabled={carregando || !podeSalvar}
            className="w-full px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {carregando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar modelo'}
          </button>
        </div>
      </form>
    </div>

    {/* Dropdown multi-select de máquinas — fora do modal para não ser clipado */}
    {dropdownAberto !== null && typeof document !== 'undefined' && createPortal(
      <>
        <div className="fixed inset-0 z-[200]" onClick={() => setDropdownAberto(null)} />
        <div
          className="fixed z-[201] rounded shadow-xl theme-modal border theme-border-table py-1 min-w-32 max-h-48 overflow-y-auto"
          style={{ top: dropdownPos.top, left: dropdownPos.left }}
        >
          <label className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer text-xs theme-text-primary hover:opacity-75">
            <input
              type="checkbox"
              checked={!linhas[dropdownAberto]?.codRecursos?.length}
              onChange={() => clearLinhaRecursos(dropdownAberto!)}
            />
            Todos
          </label>
          <div className="my-0.5 border-t theme-border-table" />
          {recursos.map((r) => (
            <label key={r.CodRecurso} className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer text-xs theme-text-primary hover:opacity-75">
              <input
                type="checkbox"
                checked={linhas[dropdownAberto]?.codRecursos?.includes(r.CodRecurso) ?? false}
                onChange={() => toggleLinhaRecurso(dropdownAberto!, r.CodRecurso)}
              />
              {r.CodRecurso}
            </label>
          ))}
        </div>
      </>,
      document.body
    )}
    </>
  )
}
