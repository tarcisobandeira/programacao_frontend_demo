'use client'
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { useEstrutura } from '@/hooks/useEstrutura'
import { Estrutura } from '@/types/Estrutura'
import { SeqCores } from '@/types/SeqCores'
import { localISOString } from '@/lib/formatarData'
import { voltarProtocolo } from '@/lib/voltarProtocolo'

const XIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)
const UpIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15" />
  </svg>
)
const DownIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)
const LeftIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
)
const RightIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
)
const PlusIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

type TipoColuna = 'texto' | 'numero'
interface Coluna { id: string; nome: string; tipo: TipoColuna }
interface Linha { label: string; valores: string[] }

function gerarId() { return Math.random().toString(36).slice(2) + Date.now().toString(36) }

function parseCorpo(corpo: string | null): { colunas: Coluna[]; linhas: Linha[] } {
  if (!corpo) return { colunas: [{ id: gerarId(), nome: '', tipo: 'texto' }, { id: gerarId(), nome: '', tipo: 'texto' }], linhas: [{ label: '', valores: [''] }] }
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
    return { colunas, linhas: linhas.length ? linhas : [{ label: '', valores: Array(nValores).fill('') }] }
  } catch {
    return { colunas: [{ id: gerarId(), nome: '', tipo: 'texto' }, { id: gerarId(), nome: '', tipo: 'texto' }], linhas: [{ label: '', valores: [''] }] }
  }
}

export default function EditarSeqCoresPage() {
  const { usuario } = useAuth()
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const id = Number(params.id)
  const codEstruturaParam = searchParams.get('codEstrutura') ?? ''
  const codRecursoParam = searchParams.get('codRecurso') ?? ''
  const { dados: recursos } = useCodRecurso()

  const [montado, setMontado] = useState(false)
  const [loadingSeq, setLoadingSeq] = useState(true)
  const [erroCarregar, setErroCarregar] = useState<string | null>(null)
  const [seqOriginal, setSeqOriginal] = useState<SeqCores | null>(null)

  const [estruturaSel, setEstruturaSel] = useState<Estrutura | null>(null)
  const [buscaEstrutura, setBuscaEstrutura] = useState('')
  const [pageEst, setPageEst] = useState(0)
  const [focoEst, setFocoEst] = useState(false)
  const { itens: estruturas, totalPages: totalPagesEst, loading: loadingEst } =
    useEstrutura(pageEst, 7, buscaEstrutura, focoEst || !!buscaEstrutura)

  const [codRecurso, setCodRecurso] = useState('')
  const [colunas, setColunas] = useState<Coluna[]>([])
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => { setMontado(true) }, [])

  useEffect(() => {
    if (!codEstruturaParam || !codRecursoParam) {
      setErroCarregar('Parâmetros inválidos.')
      setLoadingSeq(false)
      return
    }
    setLoadingSeq(true)
    apiFetch(`/seq/getSeq?codEstrutura=${encodeURIComponent(codEstruturaParam)}&codRecurso=${encodeURIComponent(codRecursoParam)}`)
      .then((r) => r.ok ? r.json() as Promise<SeqCores> : Promise.reject(new Error('Não encontrado')))
      .then((data) => {
        setSeqOriginal(data)
        setEstruturaSel({ codEstrutura: data.codEstrutura, descricao: '', nomeCliente: '', tipoProduto: '' })
        setCodRecurso(data.codRecurso)
        const { colunas: c, linhas: l } = parseCorpo(data.corpo)
        setColunas(c)
        setLinhas(l)
      })
      .catch((e: Error) => setErroCarregar(e.message))
      .finally(() => setLoadingSeq(false))
  }, [codEstruturaParam, codRecursoParam])

  const codEstrutura = estruturaSel?.codEstrutura ?? ''
  const nValorCols = Math.max(0, colunas.length - 1)

  /* ---- colunas ---- */

  const setColunaNome = (i: number, nome: string) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, nome } : c))

  const setColunaTipo = (i: number, tipo: TipoColuna) =>
    setColunas((prev) => prev.map((c, j) => j === i ? { ...c, tipo } : c))

  const addColuna = () => {
    setColunas((prev) => [...prev, { id: gerarId(), nome: '', tipo: 'texto' }])
    setLinhas((prev) => prev.map((l) => ({ ...l, valores: [...l.valores, ''] })))
  }

  const removeColuna = (i: number) => {
    if (colunas.length === 1) return
    setColunas((prev) => prev.filter((_, j) => j !== i))
    if (i > 0) {
      const vi = i - 1
      setLinhas((prev) => prev.map((l) => ({ ...l, valores: l.valores.filter((_, j) => j !== vi) })))
    }
  }

  const moveColuna = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= colunas.length) return
    setColunas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
    if (i > 0 && next > 0) {
      const vi = i - 1; const vn = next - 1
      setLinhas((prev) => prev.map((l) => {
        const v = [...l.valores]; [v[vi], v[vn]] = [v[vn], v[vi]]; return { ...l, valores: v }
      }))
    }
  }

  /* ---- linhas ---- */

  const addLinha = () =>
    setLinhas((prev) => [...prev, { label: '', valores: Array(nValorCols).fill('') }])

  const removeLinha = (i: number) =>
    setLinhas((prev) => prev.filter((_, j) => j !== i))

  const moveLinha = (i: number, dir: -1 | 1) => {
    const next = i + dir
    if (next < 0 || next >= linhas.length) return
    setLinhas((prev) => { const a = [...prev]; [a[i], a[next]] = [a[next], a[i]]; return a })
  }

  const setLinhaLabel = (i: number, v: string) =>
    setLinhas((prev) => prev.map((l, j) => j === i ? { ...l, label: v } : l))

  const setLinhaValor = (i: number, vi: number, v: string) =>
    setLinhas((prev) => prev.map((l, j) => j === i
      ? { ...l, valores: l.valores.map((x, k) => k === vi ? v : x) }
      : l
    ))

  /* ---- submit ---- */

  const colunasValidas = colunas.filter((c) => c.nome.trim())
  const podeSalvar = !!codEstrutura.trim() && !!codRecurso && colunasValidas.length >= 1

  const submit = async () => {
    setErro(null)
    setCarregando(true)
    try {
      const corpo = {
        colunas: colunasValidas.map((c) => ({ id: c.id, nome: c.nome.trim(), tipo: c.tipo })),
        linhas: linhas
          .filter((l) => l.label.trim())
          .map((l) => ({ label: l.label.trim(), valores: l.valores.map((v) => v.trim()) })),
      }
      const res = await apiFetch(`/seq/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          codEstrutura: codEstrutura.trim(),
          codRecurso,
          corpo: JSON.stringify(corpo),
          dataAlteracao: localISOString(),
          userAlteracao: usuario?.login ?? null,
        }),
      })
      if (!res.ok) throw new Error()
      router.push(voltarProtocolo())
    } catch {
      setErro('Não foi possível salvar. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  if (!montado) return null

  if (loadingSeq) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
        Carregando...
      </div>
    )
  }

  if (erroCarregar || !seqOriginal) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-red-500">
        {erroCarregar ?? 'Sequenciamento não encontrado.'}
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">

      {/* Barra de ações */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b theme-filter-bar shrink-0">
        <button
          onClick={() => router.push(voltarProtocolo())}
          className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary"
        >
          ← Voltar
        </button>

        <div className="w-px h-5 theme-border-table border-l mx-1" />

        <button
          onClick={submit}
          disabled={carregando || !podeSalvar}
          className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${podeSalvar ? 'bg-green-600 text-white' : 'theme-toggle-btn-active'}`}
        >
          {carregando ? 'Salvando...' : 'Salvar alterações'}
        </button>

        <div className="w-px h-5 theme-border-table border-l mx-1" />

        {/* Cód. Estrutura */}
        <div className="flex items-center gap-2">
          <span className="text-xs theme-text-secondary whitespace-nowrap">Cód. Estrutura</span>
          {estruturaSel ? (
            <div className="flex items-center gap-1 text-xs px-2 py-1.5 rounded theme-toggle-btn-active">
              <span className="font-mono font-medium">{estruturaSel.codEstrutura}</span>
              {estruturaSel.descricao && (
                <span className="theme-text-muted truncate max-w-32">{estruturaSel.descricao}</span>
              )}
              <button
                type="button"
                onClick={() => setEstruturaSel(null)}
                className="ml-0.5 cursor-pointer theme-header-btn"
              >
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
                placeholder="Buscar..."
                className="text-xs px-2 py-1.5 rounded theme-filter-input w-36"
              />
              {(focoEst || buscaEstrutura.trim()) && (
                <div className="absolute top-full left-0 z-20 mt-1 w-72 rounded border theme-border-table theme-modal shadow-lg overflow-hidden">
                  <div className="max-h-44 overflow-y-auto">
                    {loadingEst && <p className="text-xs theme-text-muted px-3 py-2">Carregando...</p>}
                    {!loadingEst && estruturas.length === 0 && (
                      <p className="text-xs theme-text-muted px-3 py-2">Nenhum resultado.</p>
                    )}
                    {!loadingEst && estruturas.map((e) => (
                      <button
                        key={e.codEstrutura}
                        type="button"
                        onMouseDown={(ev) => {
                          ev.preventDefault()
                          setEstruturaSel(e)
                          setBuscaEstrutura('')
                          setFocoEst(false)
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer text-left theme-toggle border-b theme-border-table last:border-b-0"
                      >
                        <span className="font-mono font-medium theme-text-primary whitespace-nowrap">{e.codEstrutura}</span>
                        <span className="theme-text-muted truncate flex-1">{e.descricao}</span>
                      </button>
                    ))}
                  </div>
                  {totalPagesEst > 1 && (
                    <div className="flex items-center justify-between px-3 py-1.5 border-t theme-border-table">
                      <button
                        type="button"
                        onClick={() => setPageEst((p) => Math.max(0, p - 1))}
                        disabled={pageEst === 0}
                        className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40"
                      >← Ant</button>
                      <span className="text-xs theme-text-muted">{pageEst + 1} / {totalPagesEst}</span>
                      <button
                        type="button"
                        onClick={() => setPageEst((p) => Math.min(totalPagesEst - 1, p + 1))}
                        disabled={pageEst >= totalPagesEst - 1}
                        className="text-xs px-2 py-0.5 rounded cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40"
                      >Próx →</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="w-px h-5 theme-border-table border-l mx-1" />

        {/* Recurso */}
        <label className="flex items-center gap-2">
          <span className="text-xs theme-text-secondary whitespace-nowrap">Recurso</span>
          <select
            value={codRecurso}
            onChange={(e) => setCodRecurso(e.target.value)}
            className="text-xs px-2 py-1.5 rounded theme-filter-input cursor-pointer"
          >
            <option value="">Selecione...</option>
            {recursos.filter((r) => r.CodSetor === '01-IMP').map((r) => (
              <option key={r.CodRecurso} value={r.CodRecurso}>{r.CodRecurso}</option>
            ))}
          </select>
        </label>
      </div>

      {erro && <div className="px-4 py-2 text-xs text-red-500 shrink-0">{erro}</div>}

      {/* Tabela unificada */}
      <div className="flex-1 overflow-auto p-4">
        <div className="flex justify-center">
        <div className="inline-block">
          <table className="tabela-fonte border-collapse">
            <thead>
              <tr>
                {colunas.map((col, i) => (
                  <th
                    key={col.id}
                    className="border theme-border-table theme-thead align-top p-0 min-w-36"
                  >
                    <div className="flex flex-col gap-1 p-2">
                      <input
                        type="text"
                        value={col.nome}
                        onChange={(e) => setColunaNome(i, e.target.value)}
                        placeholder={i === 0 ? 'Label (1ª col.)' : `Coluna ${i + 1}`}
                        className="text-xs px-1.5 py-1 rounded theme-filter-input w-full font-medium"
                      />
                      <div className="flex items-center gap-0.5">
                        {i === 0 ? (
                          <span className="text-xs theme-text-muted px-1">Texto</span>
                        ) : (
                          <select
                            value={col.tipo}
                            onChange={(e) => setColunaTipo(i, e.target.value as TipoColuna)}
                            className="text-xs px-1 py-0.5 rounded theme-filter-input cursor-pointer flex-1"
                          >
                            <option value="texto">Texto</option>
                            <option value="numero">Número</option>
                          </select>
                        )}
                        <div className="flex items-center gap-0.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => moveColuna(i, -1)}
                            disabled={i === 0}
                            title="Mover esquerda"
                            className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-25"
                          ><LeftIcon /></button>
                          <button
                            type="button"
                            onClick={() => moveColuna(i, 1)}
                            disabled={i === colunas.length - 1}
                            title="Mover direita"
                            className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-25"
                          ><RightIcon /></button>
                          <button
                            type="button"
                            onClick={() => removeColuna(i)}
                            disabled={colunas.length === 1}
                            title="Remover coluna"
                            className="p-0.5 rounded cursor-pointer text-red-400 theme-header-btn disabled:opacity-25"
                          ><XIcon /></button>
                        </div>
                      </div>
                    </div>
                  </th>
                ))}

                <th className="border theme-border-table theme-thead p-2 align-middle">
                  <button
                    type="button"
                    onClick={addColuna}
                    title="Adicionar coluna"
                    className="flex items-center gap-1 px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary text-xs whitespace-nowrap"
                  >
                    <PlusIcon /> Col.
                  </button>
                </th>

                <th className="border theme-border-table theme-thead p-2 w-14" />
              </tr>
            </thead>

            <tbody>
              {linhas.map((ln, i) => (
                <tr key={i} className={i % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                  <td className="px-1 py-1 border theme-border-table">
                    <input
                      type="text"
                      value={ln.label}
                      onChange={(e) => setLinhaLabel(i, e.target.value)}
                      placeholder="Label..."
                      className="w-full text-xs px-1.5 py-1 rounded theme-filter-input min-w-28"
                    />
                  </td>

                  {colunas.slice(1).map((col, vi) => (
                    <td key={vi} className="px-1 py-1 border theme-border-table">
                      <input
                        type={col.tipo === 'numero' ? 'number' : 'text'}
                        value={ln.valores[vi] ?? ''}
                        onChange={(e) => setLinhaValor(i, vi, e.target.value)}
                        placeholder="—"
                        className={`w-full text-xs px-1.5 py-1 rounded theme-filter-input min-w-28 ${col.tipo === 'numero' ? 'text-right' : ''}`}
                      />
                    </td>
                  ))}

                  <td className="border theme-border-table" />

                  <td className="px-1 py-1 border theme-border-table">
                    <div className="flex items-center justify-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveLinha(i, -1)}
                        disabled={i === 0}
                        className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-25"
                      ><UpIcon /></button>
                      <button
                        type="button"
                        onClick={() => moveLinha(i, 1)}
                        disabled={i === linhas.length - 1}
                        className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-25"
                      ><DownIcon /></button>
                      <button
                        type="button"
                        onClick={() => removeLinha(i)}
                        className="p-0.5 rounded cursor-pointer text-red-400 theme-header-btn"
                      ><XIcon /></button>
                    </div>
                  </td>
                </tr>
              ))}

              <tr>
                <td
                  colSpan={colunas.length + 2}
                  className="px-2 py-1.5 border theme-border-table theme-thead"
                >
                  <button
                    type="button"
                    onClick={addLinha}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary"
                  >
                    <PlusIcon /> Linha
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        </div>
      </div>
    </div>
  )
}
