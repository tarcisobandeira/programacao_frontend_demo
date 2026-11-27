'use client'
/**
 * Modal de criação/edição de sequenciamento de cores: vinculado a codEstrutura + codRecurso.
 * O corpo armazena colunas (estrutura) + linhas com label e valores preenchidos.
 */
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useAuth } from '@/context/AuthContext'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { useEstrutura } from '@/hooks/useEstrutura'
import { SeqCores } from '@/types/SeqCores'
import { Estrutura } from '@/types/Estrutura'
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

interface Coluna { id: string; nome: string; tipo: TipoColuna }

/** Linha com label (1ª coluna) + valores para as demais colunas */
interface Linha { label: string; valores: string[] }

interface CorpoSeq { colunas: Coluna[]; linhas: Linha[] }

function parseCorpo(corpo: string | null): CorpoSeq {
  if (!corpo) return { colunas: [], linhas: [] }
  try {
    const parsed = JSON.parse(corpo)
    const colunas: Coluna[] = (parsed.colunas ?? []).map((c: any, ci: number) =>
      typeof c === 'string'
        ? { id: `col-${ci}`, nome: c, tipo: 'texto' as TipoColuna }
        : { id: c.id ?? `col-${ci}`, nome: c.nome ?? '', tipo: c.tipo ?? 'texto' }
    )
    const nValores = Math.max(0, colunas.length - 1)
    const linhas: Linha[] = (parsed.linhas ?? []).map((l: any) => ({
      label: l.label ?? '',
      valores: Array.isArray(l.valores)
        ? [...l.valores, ...Array(Math.max(0, nValores - l.valores.length)).fill('')]
        : Array(nValores).fill(''),
    }))
    return { colunas, linhas }
  } catch { return { colunas: [], linhas: [] } }
}

export default function SeqCoresModal({
  seq,
  onClose,
  onSalvo,
}: {
  seq: SeqCores | null
  onClose: () => void
  onSalvo: () => void
}) {
  const { usuario } = useAuth()
  const { dados: recursos } = useCodRecurso()
  const editando = seq !== null
  const inicial = parseCorpo(seq?.corpo ?? null)

  const [estruturaSel, setEstruturaSel] = useState<Estrutura | null>(
    seq ? { codEstrutura: seq.codEstrutura, descricao: '', nomeCliente: '', tipoProduto: '' } : null
  )
  const [buscaEstrutura, setBuscaEstrutura] = useState('')
  const [pageEst, setPageEst] = useState(0)
  const [focoEst, setFocoEst] = useState(false)
  const [codRecurso, setCodRecurso] = useState(seq?.codRecurso ?? '')

  const { itens: estruturas, totalPages: totalPagesEst, loading: loadingEst } = useEstrutura(pageEst, 7, buscaEstrutura, focoEst || !!buscaEstrutura)

  const codEstrutura = estruturaSel?.codEstrutura ?? ''
  const [colunas,  setColunas]  = useState<Coluna[]>(inicial.colunas.length ? inicial.colunas : [{ id: gerarId(), nome: '', tipo: 'texto' }])
  const [linhas,   setLinhas]   = useState<Linha[]>(inicial.linhas)
  const [carregando, setCarregando] = useState(false)
  const [erro,     setErro]     = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  /* ---- manipulação de colunas ---- */

  const setColunaNome = (i: number, nome: string) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, nome } : c))
  const setColunaTipo = (i: number, tipo: TipoColuna) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, tipo } : c))

  const addColuna = () => {
    setColunas((prev) => [...prev, { id: gerarId(), nome: '', tipo: 'texto' }])
    // acrescenta uma célula vazia em cada linha existente
    setLinhas((prev) => prev.map((l) => ({ ...l, valores: [...l.valores, ''] })))
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>('.seq-coluna-input')
      inputs[inputs.length - 1]?.focus()
    }, 0)
  }

  const removeColuna = (i: number) => {
    if (colunas.length === 1) return
    setColunas((prev) => prev.filter((_, j) => j !== i))
    if (i > 0) {
      // remove o valor correspondente (valores não inclui a 1ª coluna/label)
      const vi = i - 1
      setLinhas((prev) => prev.map((l) => ({ ...l, valores: l.valores.filter((_, j) => j !== vi) })))
    }
  }

  const moveColuna = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= colunas.length) return
    setColunas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
    // se ambas as posições são value-columns (i > 0 && next > 0), troca nos valores também
    if (i > 0 && next > 0) {
      const vi = i - 1; const vn = next - 1
      setLinhas((prev) => prev.map((l) => {
        const v = [...l.valores]; [v[vi], v[vn]] = [v[vn], v[vi]]; return { ...l, valores: v }
      }))
    }
  }

  /* ---- manipulação de linhas ---- */

  const nValorCols = Math.max(0, colunas.length - 1)

  const addLinha = () => {
    setLinhas((prev) => [...prev, { label: '', valores: Array(nValorCols).fill('') }])
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>('.seq-linha-label')
      inputs[inputs.length - 1]?.focus()
    }, 0)
  }

  const removeLinha = (i: number) => setLinhas((prev) => prev.filter((_, j) => j !== i))
  const moveLinha   = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= linhas.length) return
    setLinhas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
  }

  const setLinhaLabel  = (i: number, v: string) =>
    setLinhas((prev) => prev.map((l, j) => j === i ? { ...l, label: v } : l))
  const setLinhaValor  = (i: number, vi: number, v: string) =>
    setLinhas((prev) => prev.map((l, j) => j === i
      ? { ...l, valores: l.valores.map((x, k) => k === vi ? v : x) }
      : l
    ))

  /* ---- submit ---- */

  const colunasValidas = colunas.filter((c) => c.nome.trim())
  const podeSalvar = !!codEstrutura.trim() && !!codRecurso && colunasValidas.length >= 1

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    setCarregando(true)
    try {
      const corpo: CorpoSeq = {
        colunas: colunasValidas.map((c) => ({ id: c.id, nome: c.nome.trim(), tipo: c.tipo })),
        linhas: linhas
          .filter((l) => l.label.trim())
          .map((l) => ({ label: l.label.trim(), valores: l.valores.map((v) => v.trim()) })),
      }
      let res: Response
      if (editando) {
        res = await apiFetch(`/seq/update`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: seq!.id,
            codEstrutura: codEstrutura.trim(),
            codRecurso,
            corpo: JSON.stringify(corpo),
            dataAlteracao: localISOString(),
            userAlteracao: usuario?.login ?? null,
          }),
        })
      } else {
        res = await apiFetch(`/seq/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            codEstrutura: codEstrutura.trim(),
            codRecurso,
            corpo: JSON.stringify(corpo),
            dataInclusao: localISOString(),
            userInclusao: usuario?.login ?? null,
          }),
        })
      }
      if (!res.ok) throw new Error()
      onSalvo()
      onClose()
    } catch {
      setErro('Não foi possível salvar. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  const valorCols = colunas.filter((_, i) => i > 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay">
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-4/5 max-w-4xl flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal max-h-dvh"
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table shrink-0">
          <span className="text-sm font-semibold theme-text-primary">
            {editando ? `Editar — ${seq!.codEstrutura} / ${seq!.codRecurso}` : 'Novo sequenciamento de cores'}
          </span>
          <button type="button" onClick={onClose} title="Fechar"
            className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn">
            <XIcon />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex flex-col gap-5 p-4 overflow-y-auto">

          {/* Identificação */}
          <div className="flex gap-3">
            {/* Cód. Estrutura — seletor com busca */}
            <div className="flex flex-col gap-1 flex-1">
              <span className="text-xs theme-text-secondary">Cód. Estrutura</span>
              {estruturaSel ? (
                <div className="flex items-center gap-1 text-sm px-2 py-1.5 rounded theme-toggle-btn-active self-start max-w-full">
                  <span className="font-mono font-medium truncate">{estruturaSel.codEstrutura}</span>
                  {estruturaSel.descricao && (
                    <span className="text-xs theme-text-muted truncate max-w-40">{estruturaSel.descricao}</span>
                  )}
                  <button type="button" onClick={() => setEstruturaSel(null)} className="ml-1 shrink-0 cursor-pointer theme-header-btn">
                    <XIcon />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="text"
                    value={buscaEstrutura}
                    onChange={(e) => { setBuscaEstrutura(e.target.value); setPageEst(0) }}
                    onFocus={() => setFocoEst(true)}
                    onBlur={() => setTimeout(() => setFocoEst(false), 150)}
                    autoFocus
                    placeholder="Buscar Cód. Estrutura..."
                    className="text-sm px-2 py-1.5 rounded theme-filter-input w-full"
                  />
                  {(focoEst || buscaEstrutura.trim()) && (
                    <div className="absolute top-full left-0 right-0 z-20 mt-1 rounded border theme-border-table theme-modal shadow-lg overflow-hidden">
                      <div className="max-h-44 overflow-y-auto">
                        {loadingEst && <p className="text-xs theme-text-muted px-3 py-2">Carregando...</p>}
                        {!loadingEst && estruturas.length === 0 && (
                          <p className="text-xs theme-text-muted px-3 py-2">Nenhum resultado.</p>
                        )}
                        {!loadingEst && estruturas.map((e) => (
                          <button
                            key={e.codEstrutura}
                            type="button"
                            onMouseDown={(ev) => { ev.preventDefault(); setEstruturaSel(e); setBuscaEstrutura(''); setFocoEst(false) }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer text-left theme-toggle border-b theme-border-table last:border-b-0"
                          >
                            <span className="font-mono font-medium theme-text-primary whitespace-nowrap">{e.codEstrutura}</span>
                            <span className="theme-text-muted truncate flex-1">{e.descricao}</span>
                          </button>
                        ))}
                      </div>
                      {totalPagesEst > 1 && (
                        <div className="flex items-center justify-between px-3 py-1.5 border-t theme-border-table">
                          <button type="button" onClick={() => setPageEst((p) => Math.max(0, p - 1))} disabled={pageEst === 0}
                            className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40">← Ant</button>
                          <span className="text-xs theme-text-muted">{pageEst + 1} / {totalPagesEst}</span>
                          <button type="button" onClick={() => setPageEst((p) => Math.min(totalPagesEst - 1, p + 1))} disabled={pageEst >= totalPagesEst - 1}
                            className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40">Próx →</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <label className="flex flex-col gap-1 flex-1">
              <span className="text-xs theme-text-secondary">Recurso</span>
              <select
                value={codRecurso} onChange={(e) => setCodRecurso(e.target.value)}
                required className="text-sm px-2 py-1.5 rounded theme-filter-input cursor-pointer"
              >
                <option value="">Selecione...</option>
                {recursos.map((r) => (
                  <option key={r.CodRecurso} value={r.CodRecurso}>{r.CodRecurso}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Definição de colunas */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium theme-text-secondary">Colunas</span>
            <div className="flex flex-col gap-1">
              {colunas.map((col, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="text-xs theme-text-muted w-5 text-right shrink-0">{i + 1}.</span>
                  <input
                    type="text" value={col.nome} onChange={(e) => setColunaNome(i, e.target.value)}
                    placeholder={i === 0 ? 'Ex.: Cor (label da linha)' : `Ex.: Coluna ${i + 1}`}
                    className="seq-coluna-input flex-1 text-xs px-2 py-1.5 rounded theme-filter-input"
                  />
                  {i === 0
                    ? <span className="text-xs px-1.5 py-1.5 rounded theme-text-muted shrink-0 w-20">Texto</span>
                    : <select value={col.tipo} onChange={(e) => setColunaTipo(i, e.target.value as TipoColuna)}
                        className="text-xs px-1.5 py-1.5 rounded theme-filter-input cursor-pointer shrink-0 w-20">
                        <option value="texto">Texto</option>
                        <option value="numero">Número</option>
                      </select>
                  }
                  <button type="button" onClick={() => moveColuna(i, -1)} disabled={i === 0}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30"><UpIcon /></button>
                  <button type="button" onClick={() => moveColuna(i, 1)} disabled={i === colunas.length - 1}
                    className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30"><DownIcon /></button>
                  <button type="button" onClick={() => removeColuna(i)} disabled={colunas.length === 1}
                    className="p-1 rounded cursor-pointer text-red-400 theme-header-btn disabled:opacity-30"><XIcon /></button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={addColuna}
                className="text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary">
                + Coluna
              </button>
              <p className="text-xs theme-text-muted">A 1ª coluna é o label da linha; as demais recebem os valores.</p>
            </div>
          </div>

          {/* Tabela de dados */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium theme-text-secondary">Dados</span>
              <button type="button" onClick={addLinha}
                className="text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary">
                + Linha
              </button>
            </div>
            {linhas.length === 0 && (
              <p className="text-xs theme-text-muted">Nenhuma linha. Clique em "+ Linha" para adicionar.</p>
            )}
            {linhas.length > 0 && (
              <div className="overflow-x-auto">
                <table className="tabela-fonte w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="text-xs font-medium text-left px-2 py-1.5 border theme-thead theme-border-table w-5">#</th>
                      {colunas.map((col, ci) => (
                        <th key={ci} className="text-xs font-medium text-left px-2 py-1.5 border theme-thead theme-border-table whitespace-nowrap">
                          {col.nome || `Col. ${ci + 1}`}
                        </th>
                      ))}
                      <th className="text-xs font-medium px-2 py-1.5 border theme-thead theme-border-table w-16">Ordem</th>
                      <th className="text-xs font-medium px-2 py-1.5 border theme-thead theme-border-table w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.map((ln, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                        <td className="px-2 py-1 border theme-border-table text-xs text-center theme-text-muted">{i + 1}</td>
                        <td className="px-1 py-1 border theme-border-table">
                          <input
                            type="text" value={ln.label} onChange={(e) => setLinhaLabel(i, e.target.value)}
                            placeholder="Label"
                            className="seq-linha-label w-full text-xs px-1.5 py-1 rounded theme-filter-input"
                          />
                        </td>
                        {valorCols.map((_, vi) => (
                          <td key={vi} className="px-1 py-1 border theme-border-table">
                            <input
                              type="text" value={ln.valores[vi] ?? ''}
                              onChange={(e) => setLinhaValor(i, vi, e.target.value)}
                              placeholder="—"
                              className="w-full text-xs px-1.5 py-1 rounded theme-filter-input"
                            />
                          </td>
                        ))}
                        <td className="px-1 py-1 border theme-border-table">
                          <div className="flex items-center justify-center gap-0.5">
                            <button type="button" onClick={() => moveLinha(i, -1)} disabled={i === 0}
                              className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30"><UpIcon /></button>
                            <button type="button" onClick={() => moveLinha(i, 1)} disabled={i === linhas.length - 1}
                              className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30"><DownIcon /></button>
                          </div>
                        </td>
                        <td className="px-1 py-1 border theme-border-table">
                          <button type="button" onClick={() => removeLinha(i)}
                            className="p-0.5 rounded cursor-pointer text-red-400 theme-header-btn flex items-center justify-center w-full"><XIcon /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {erro && <span className="text-xs text-red-500">{erro}</span>}
        </div>

        {/* Rodapé */}
        <div className="px-4 py-3 border-t theme-border-table shrink-0">
          <button
            type="submit"
            disabled={carregando || !podeSalvar}
            className="w-full px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {carregando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar sequenciamento'}
          </button>
        </div>
      </form>
    </div>
  )
}
