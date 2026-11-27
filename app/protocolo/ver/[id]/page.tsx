'use client'
/**
 * Página de visualização/impressão de protocolo: exibe dados de identificação,
 * vínculos de estrutura e tabelas de modelos formatadas para impressão.
 */
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useParams, useSearchParams } from 'next/navigation'
import { Protocolo } from '@/types/Protocolo'
import { ProtocoloEstrutura } from '@/types/ProtocoloEstrutura'
import { Usuario } from '@/types/Usuario'
import { Modelo } from '@/types/Modelo'
import { SeqCores } from '@/types/SeqCores'
import { useModelos } from '@/hooks/useModelos'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import styles from '@/styles/protocolo-ver.module.css'

type TipoColuna = 'texto' | 'numero'
interface ColunaDef { id?: string; nome: string; tipo: TipoColuna }
interface LinhaDados { label: string; valores: string[] }
interface LinhaTemplate { label: string; codRecursos?: string[] }
interface ModeloProtocolo { modeloId: number; nome: string; colunas: ColunaDef[]; linhas: LinhaDados[] }

function parseCorpoModelo(corpo: string | null): { colunas: ColunaDef[]; linhas: LinhaTemplate[] } {
  if (!corpo) return { colunas: [], linhas: [] }
  try {
    const parsed = JSON.parse(corpo)
    const colunas: ColunaDef[] = (parsed.colunas ?? []).map((c: any, ci: number) =>
      typeof c === 'string'
        ? { id: `col-${ci}`, nome: c, tipo: 'texto' as TipoColuna }
        : { id: c.id ?? `col-${ci}`, nome: c.nome ?? '', tipo: c.tipo ?? 'texto' }
    )
    const linhas: LinhaTemplate[] = (parsed.linhas ?? []).map((l: any) => ({
      label: l.label ?? '',
      codRecursos: l.codRecursos ?? (l.codRecurso ? [l.codRecurso] : undefined),
    }))
    return { colunas, linhas }
  } catch { return { colunas: [], linhas: [] } }
}

function filtrarLinhasPorRecurso(linhas: LinhaTemplate[], codRecurso: string): LinhaTemplate[] {
  return linhas.filter((l) => !l.codRecursos?.length || l.codRecursos.includes(codRecurso))
}

function parseCorpoProtocolo(corpo: string | null, catalog: Modelo[], codRecurso?: string): ModeloProtocolo[] {
  if (!corpo) return []
  try {
    const parsed: { grupos: any[] } = JSON.parse(corpo)
    return (parsed.grupos ?? []).flatMap((g: any): ModeloProtocolo[] => {
      const isOld = g.colunas !== undefined || Array.isArray(g.linhas?.[0]?.valores)
      if (isOld) {
        return [{ modeloId: g.grupoId, nome: g.nome ?? '', colunas: g.colunas ?? [], linhas: g.linhas ?? [] }]
      }
      const model = catalog.find((m) => m.id === g.grupoId)
      if (!model) return []
      const { colunas: modelCols, linhas: modelLinhas } = parseCorpoModelo(model.corpo)
      const valorCols = modelCols.slice(1)
      const padraoStored = (g.linhas ?? []).filter((l: any) => l.padrao)
      const userLines = (g.linhas ?? []).filter((l: any) => !l.padrao)
      const linhasFiltradas = codRecurso ? filtrarLinhasPorRecurso(modelLinhas, codRecurso) : modelLinhas
      return [{
        modeloId: g.grupoId,
        nome: model.nome ?? '',
        colunas: modelCols,
        linhas: [
          ...linhasFiltradas.map((ml, idx) => ({
            label: ml.label,
            valores: valorCols.map((col) => padraoStored[idx]?.valores?.[col.id ?? `idx-${valorCols.indexOf(col)}`] ?? ''),
          })),
          ...userLines.map((ul: any) => ({
            label: ul.label ?? '',
            valores: valorCols.map((col) => ul.valores?.[col.id ?? `idx-${valorCols.indexOf(col)}`] ?? ''),
          })),
        ],
      }]
    })
  } catch { return [] }
}

const PrintIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
)

export default function ProtocoloVerPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const id = Number(params.id)
  const codEstruturaFiltro = searchParams.get('e')
  const { dados: modelosCatalog, loading: loadModelos } = useModelos()
  const { dados: recursos } = useCodRecurso()
  const [protocolo, setProtocolo] = useState<Protocolo | null>(null)
  const [estruturas, setEstruturas] = useState<ProtocoloEstrutura[]>([])
  const [nomeUsuario, setNomeUsuario] = useState<Map<string, string>>(new Map())
  const [seqCores, setSeqCores] = useState<SeqCores | null>(null)
  const [seqCarregado, setSeqCarregado] = useState(false)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    Promise.all([
      apiFetch(`/protocolo/${id}`)
        .then((r) => { if (!r.ok) throw new Error('Protocolo não encontrado'); return r.json() as Promise<Protocolo> }),
      apiFetch(`/pe/all`)
        .then((r) => r.ok ? (r.json() as Promise<ProtocoloEstrutura[]>) : Promise.resolve([] as ProtocoloEstrutura[]))
        .catch(() => [] as ProtocoloEstrutura[]),
      apiFetch(`/lista/usuario`)
        .then((r) => r.ok ? (r.json() as Promise<Usuario[]>) : Promise.resolve([] as Usuario[]))
        .catch(() => [] as Usuario[]),
    ])
      .then(([protocoloData, peData, usuarios]) => {
        setProtocolo(protocoloData)
        const vinculadas = peData.filter((pe) => pe.protocolo.id === id)
        setEstruturas(
          codEstruturaFiltro
            ? vinculadas.filter((pe) => pe.estrutura.codEstrutura === codEstruturaFiltro)
            : vinculadas
        )
        setNomeUsuario(new Map(usuarios.map((u) => [u.login, u.nome])))
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setLoading(false))
  }, [id, codEstruturaFiltro])

  useEffect(() => {
    setSeqCarregado(false)
    setSeqCores(null)
    const recursoImp = recursos.some((r) => r.CodRecurso === protocolo?.codRecurso && r.CodSetor === '01-IMP')
    if (!protocolo?.codRecurso || !codEstruturaFiltro || !recursoImp) return
    const controller = new AbortController()
    const params = new URLSearchParams({ codEstrutura: codEstruturaFiltro, codRecurso: protocolo.codRecurso })
    apiFetch(`/seq/getSeq?${params}`, { signal: controller.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((data: SeqCores | null) => setSeqCores(data ?? null))
      .catch(() => {})
      .finally(() => setSeqCarregado(true))
    return () => controller.abort()
  }, [protocolo, codEstruturaFiltro, recursos])

  if (loading || loadModelos) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
        Carregando...
      </div>
    )
  }

  if (erro || !protocolo) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-red-500">
        {erro ?? 'Protocolo não encontrado.'}
      </div>
    )
  }

  const modelos = parseCorpoProtocolo(protocolo.corpo, modelosCatalog, protocolo.codRecurso ?? undefined)
  const criadoPor = protocolo.criadoPor ? (nomeUsuario.get(protocolo.criadoPor) ?? protocolo.criadoPor) : null

  const seqParsed = (() => {
    if (!seqCores?.corpo) return null
    try {
      const parsed = JSON.parse(seqCores.corpo)
      const colunas: { id?: string; nome: string; tipo: string }[] = (parsed.colunas ?? []).map((c: any, ci: number) =>
        typeof c === 'string' ? { nome: c, tipo: 'texto' } : { id: c.id ?? `col-${ci}`, nome: c.nome ?? '', tipo: c.tipo ?? 'texto' }
      )
      const linhas: { label: string; valores: string[] }[] = (parsed.linhas ?? []).map((l: any) => ({
        label: l.label ?? '',
        valores: Array.isArray(l.valores) ? l.valores : [],
      }))
      return { colunas, linhas }
    } catch { return null }
  })()

  return (
    <div className="flex flex-col flex-1 min-h-0">

      {/* Barra superior */}
      <div className={`${styles.semImpressao} flex items-center justify-end px-4 py-2 border-b theme-filter-bar`}>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer theme-header-btn theme-text-secondary"
        >
          <PrintIcon /> Imprimir
        </button>
      </div>

      {/* Área central — tela */}
      <div className={`${styles.fichaImpressao} flex-1 overflow-y-auto p-4`}>
        <div className="w-full max-w-4xl mx-auto space-y-6">

          {/* Card de identificação */}
          <div className="rounded-lg border theme-border-table overflow-hidden">
            <div className="px-4 py-3 border-b theme-border-table theme-thead">
              <h1 className="text-base font-semibold theme-text-primary">{protocolo.nome ?? '—'}</h1>
            </div>

            {estruturas.length > 0 ? (
              <div className="divide-y theme-border-table">
                {estruturas.map((pe) => (
                  <div key={pe.id} className="px-4 py-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
                    <div>
                      <p className="text-xs theme-text-muted mb-0.5">Cód. Estrutura</p>
                      <p className="text-sm font-mono theme-text-primary">{pe.estrutura.codEstrutura}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <p className="text-xs theme-text-muted mb-0.5">Descrição</p>
                      <p className="text-sm theme-text-primary">{pe.estrutura.descricao || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-muted mb-0.5">Cliente</p>
                      <p className="text-sm theme-text-primary">{pe.estrutura.nomeCliente || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-muted mb-0.5">Tipo Produto</p>
                      <p className="text-sm theme-text-primary">{pe.estrutura.tipoProduto || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-muted mb-0.5">Máquina</p>
                      <p className="text-sm font-medium theme-text-primary">{protocolo.codRecurso ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-muted mb-0.5">Atividade</p>
                      <p className="text-sm theme-text-primary">{protocolo.codAtiv ?? '—'}</p>
                    </div>
                    {criadoPor && (
                      <div>
                        <p className="text-xs theme-text-muted mb-0.5">Criado por</p>
                        <p className="text-sm theme-text-primary">{criadoPor}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                <div>
                  <p className="text-xs theme-text-muted mb-0.5">Máquina</p>
                  <p className="text-sm font-medium theme-text-primary">{protocolo.codRecurso ?? '—'}</p>
                </div>
                {criadoPor && (
                  <div>
                    <p className="text-xs theme-text-muted mb-0.5">Criado por</p>
                    <p className="text-sm theme-text-primary">{criadoPor}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs theme-text-muted mb-0.5">Atividade</p>
                  <p className="text-sm theme-text-primary">{protocolo.codAtiv ?? '—'}</p>
                </div>
              </div>
            )}
          </div>

          {/* Aviso: seq cores não cadastrado */}
          {seqCarregado && !seqCores && codEstruturaFiltro &&
           recursos.some((r) => r.CodRecurso === protocolo.codRecurso && r.CodSetor === '01-IMP') && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-amber-500 theme-modal">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500 shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Sequenciamento de Cores não cadastrado para este protocolo.
              </p>
            </div>
          )}

          {/* Sequenciamento de cores (exibido se existir para codEstrutura + codRecurso) */}
          {seqParsed && (
            <div className="rounded-lg border theme-border-table overflow-hidden">
              <div className="px-3 py-2 border-b theme-border-table theme-thead">
                <span className="text-sm font-semibold theme-text-primary">Sequenciamento de Cores</span>
              </div>
              <div className="overflow-x-auto">
                <table className="tabela-fonte w-full">
                  <thead>
                    <tr>
                      {seqParsed.colunas.map((col, ci) => (
                        <th key={ci} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead theme-border-table text-xs">
                          {col.nome || `Coluna ${ci + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {seqParsed.linhas.map((ln, li) => (
                      <tr key={li} className={li % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                        <td className="px-3 py-2 border theme-border-table">
                          <span className="text-xs theme-text-primary">{ln.label || '—'}</span>
                        </td>
                        {seqParsed.colunas.slice(1).map((col, vi) => (
                          <td key={vi} className={`px-3 py-2 border theme-border-table ${col.tipo === 'numero' ? 'text-right font-mono' : ''}`}>
                            <span className="text-xs theme-text-primary">{ln.valores[vi] ?? '—'}</span>
                          </td>
                        ))}
                      </tr>
                    ))}
                    {seqParsed.linhas.length === 0 && (
                      <tr>
                        <td colSpan={seqParsed.colunas.length} className="px-3 py-4 text-center text-xs theme-text-muted border theme-border-table">
                          Nenhuma linha.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {modelos.length === 0 && !seqParsed && (
            <div className="flex items-center justify-center py-20">
              <p className="text-sm theme-text-muted">Nenhum modelo neste protocolo.</p>
            </div>
          )}
          {modelos.length === 0 && seqParsed && null}

          {modelos.map((mod) => {
            const valorCols = mod.colunas.slice(1)
            return (
              <div key={mod.modeloId} className="rounded-lg border theme-border-table overflow-hidden">
                <div className="px-3 py-2 border-b theme-border-table theme-thead">
                  <span className="text-sm font-semibold theme-text-primary">{mod.nome}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="tabela-fonte w-full">
                    <thead>
                      <tr>
                        {mod.colunas.map((col, ci) => (
                          <th key={ci} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead theme-border-table text-xs">
                            {col.nome || `Coluna ${ci + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {mod.linhas.map((ln, li) => (
                        <tr key={li} className={li % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                          <td className="px-3 py-2 border theme-border-table">
                            <span className="text-xs theme-text-primary">{ln.label || '—'}</span>
                          </td>
                          {valorCols.map((col, vi) => (
                            <td key={vi} className={`px-3 py-2 border theme-border-table ${col.tipo === 'numero' ? 'text-right font-mono' : ''}`}>
                              <span className="text-xs theme-text-primary">{ln.valores[vi] ?? '—'}</span>
                            </td>
                          ))}
                        </tr>
                      ))}
                      {mod.linhas.length === 0 && (
                        <tr>
                          <td colSpan={mod.colunas.length} className="px-3 py-4 text-center text-xs theme-text-muted border theme-border-table">
                            Nenhuma linha.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
