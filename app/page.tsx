'use client'
import { Suspense, useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import styles from '@/styles/programacao.module.css'
import { useRecurso } from '@/context/RecursoContext'
import { useProg } from '@/hooks/useProg'
import { useAlteracoes, direcao, resumoAlteracao } from '@/hooks/useAlteracoes'
import { ColGrupo, colunasFull, colunasSimples } from '@/config/colunas'
import AlteracoesModal from '@/components/AlteracoesModal'
import ImagemViewer from '@/components/ImagemViewer'
import CoresModal from '@/components/CoresModal'
import MobileRecursoSelect from '@/components/MobileRecursoSelect'
import ProgMetroTable from '@/components/ProgMetroTable'
import { useImagensExistentes } from '@/hooks/useImagensExistentes'
import { useEmpenhos, chaveEmpenho } from '@/hooks/useEmpenho'
import { useComponentes } from '@/hooks/useComponentes'
import { useProtocoloEstruturas } from '@/hooks/useProtocoloEstruturas'
import { Empenho } from '@/types/Empenho'
import { Componente } from '@/types/Componente'
import { abrirImagemNovaAba } from '@/lib/baixarImagem'
import { formatarNumero } from '@/lib/formatarNumero'
import { ColDef } from '@/config/colunas/types'
import { Prog } from '@/types/Prog'
import moment from 'moment'

moment.locale('pt-br')

const VISTAS: Record<string, ColGrupo[]> = {
  simples:  colunasSimples,
  completa: colunasFull,
}

const SUMARIO = new Set<keyof Prog>(['dtIniPlan', 'dtEntrega', 'nomeCliente', 'produto'])

const SEM_IMPRESSAO = new Set<keyof Prog>([
  'qtdProduzida', 'printColor', 'printHeight', 'pa', 'padraoCor', 'docOk',
])
const COLUNAS_IMPRESSAO = colunasSimples
  .flatMap((g) => g.cols)
  .filter((c) => !SEM_IMPRESSAO.has(c.key))

const NOWRAP_IMPRESSAO = new Set<keyof Prog>(['numOrdem', 'qtdPlanejada'])
const TRUNCAR_IMPRESSAO = new Set<keyof Prog>(['produto', 'nomeCliente'])
const ESTREITO_IMPRESSAO = new Set<keyof Prog>(['pendImp'])

const TAMANHO_PAGINA = 100
const LIMITE_IMPRESSAO = 20

const ProtocoloIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="print:hidden">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
)

const BellIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block theme-text-secondary">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
)

const PrinterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
)

const VisualizadorIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
)

const NovaAbaIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
)

function RecursoDetalhe({ recursoCode }: { recursoCode: string }) {
  const { vista, setProgStats, filtroNumOrdem, setFiltroNumOrdem, abrirImagemFora, setAbrirImagemFora } = useRecurso()
  const { dados, loading, error } = useProg(recursoCode)
  const alteracoes = useAlteracoes(recursoCode)
  const [modalOrdem, setModalOrdem] = useState<string | null>(null)
  const [viewer, setViewer] = useState<{ tipo: 'PA' | 'CM'; chave: string; titulo?: string } | null>(null)
  const [coresModal, setCoresModal] = useState<{ codEstrutura: string; titulo?: string } | null>(null)

  const paImgs = useImagensExistentes('PA', true)
  const cmImgs = useImagensExistentes('CM', true)

  const tituloImagem = (row: Prog) =>
    [
      row.numOrdem && `OP ${String(row.numOrdem).trim()}`,
      row.codEstrutura && `CM ${String(row.codEstrutura).trim()}`,
      row.produto && String(row.produto).trim(),
    ]
      .filter(Boolean)
      .join(' • ')

  const abrirImagem = (tipo: 'PA' | 'CM', chave: string, row?: Prog) => {
    const titulo = row ? tituloImagem(row) : undefined
    if (abrirImagemFora) abrirImagemNovaAba(tipo, chave, titulo)
    else setViewer({ tipo, chave, titulo })
  }

  const dadosOrdenados = useMemo(() => [...dados].sort((a, b) => {
    const da = a.dtIniPlan || ''
    const db = b.dtIniPlan || ''
    if (!da) return 1
    if (!db) return -1
    return da.localeCompare(db)
  }), [dados])

  const termoBusca = filtroNumOrdem.trim().toLowerCase()
  const dadosFiltrados = termoBusca
    ? dadosOrdenados.filter((row) =>
        [row.numOrdem, row.nomeCliente, row.produto, row.codAtiv, row.codEstrutura]
          .some((v) => String(v ?? '').toLowerCase().includes(termoBusca)))
    : dadosOrdenados

  useEffect(() => {
    setProgStats({ total: dadosFiltrados.length, loading, error })
  }, [dadosFiltrados.length, loading, error, setProgStats])

  const [pagina, setPagina] = useState(0)
  const totalPaginas = Math.max(1, Math.ceil(dadosFiltrados.length / TAMANHO_PAGINA))
  const paginaAtual = Math.min(pagina, totalPaginas - 1)
  const dadosPagina = dadosFiltrados.slice(
    paginaAtual * TAMANHO_PAGINA,
    paginaAtual * TAMANHO_PAGINA + TAMANHO_PAGINA,
  )

  const dadosImpressao = dadosFiltrados.slice(0, LIMITE_IMPRESSAO)

  useEffect(() => {
    setPagina(0)
  }, [filtroNumOrdem])

  const imprimir = () => {
    const rec = recursoCode
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '')
    const tituloOriginal = document.title
    document.title = `programacao_${rec}_${moment().format('YYYY-MM-DD_HH-mm-ss')}`
    const restaurar = () => {
      document.title = tituloOriginal
      window.removeEventListener('afterprint', restaurar)
    }
    window.addEventListener('afterprint', restaurar)
    window.print()
  }

  const { mapa: empenhos } = useEmpenhos(true)
  const empenhoLinha = (row: Prog): Empenho[] =>
    empenhos.get(chaveEmpenho(row.numOrdem, row.codAtiv)) ?? []

  const { mapa: componentesMapa } = useComponentes(true)
  const componenteLinha = (row: Prog): Componente[] =>
    componentesMapa.get(String(row.codEstrutura ?? '').trim()) ?? []

  const protocoloEstruturas = useProtocoloEstruturas()
  const protocoloLigacaoMap = useMemo(
    () => new Map(
      protocoloEstruturas.dados.map((pe) => [
        `${pe.estrutura.codEstrutura}|${pe.protocolo.codRecurso ?? ''}|${pe.protocolo.codAtiv ?? ''}`,
        pe,
      ])
    ),
    [protocoloEstruturas.dados]
  )

  const colunas   = VISTAS[vista] ?? colunasSimples
  const todasCols = colunas.flatMap((g) => g.cols)

  const [expandidos, setExpandidos] = useState<Set<React.Key>>(new Set())
  const alternarExpandir = (id: React.Key) =>
    setExpandidos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const valorCelula = (col: ColDef, row: Prog): { display: React.ReactNode; titulo: string } => {
    const val = row[col.key]
    let display: React.ReactNode
    let titulo = ''

    if (col.key === 'codItem' || col.key === 'descMaterial') {
      const lista = empenhoLinha(row)
      if (lista.length === 0) {
        return { display: <span className="theme-text-muted">—</span>, titulo: '' }
      }
      const textos = lista.map((e) =>
        col.key === 'codItem'
          ? String(e.codItem ?? '')
          : [e.descricao, e.quantidade != null ? `${e.quantidade} ${e.unidade ?? ''}`.trim() : '']
              .filter(Boolean)
              .join(' — '),
      )
      return {
        display: (
          <div className="flex flex-col">
            {lista.map((e, i) => (
              <span
                key={e.id ?? i}
                title={textos[i]}
                className={`empenho-linha ${col.key === 'codItem' ? 'empenho-nowrap' : ''} block truncate py-1 ${i > 0 ? 'border-t theme-border-table' : ''}`}
              >
                {textos[i] || <span className="theme-text-muted">—</span>}
              </span>
            ))}
          </div>
        ),
        titulo: textos.join(' | '),
      }
    }

    if (col.merge && col.merge.length > 0) {
      const partes = [col.key, ...col.merge]
        .map((k) => row[k])
        .filter((v) => v != null && v !== '')
        .map((v) => String(v))
      titulo = partes.join(' / ')
      display = partes.length > 0 ? titulo : <span className="theme-text-muted">—</span>
    } else if (val == null || val === '') {
      display = <span className="theme-text-muted">—</span>
    } else if (col.tipo === 'data') {
      const m = moment(String(val), moment.ISO_8601, true)
      if (m.isValid()) {
        const temHora = m.hour() !== 0 || m.minute() !== 0
        display = m.format(temHora ? 'DD/MM/YYYY HH:mm' : 'DD/MM/YYYY')
      } else {
        display = String(val)
      }
      titulo = String(val)
    } else if (col.tipo === 'numero') {
      const n = Number(val)
      const fmt = Number.isFinite(n) ? formatarNumero(n, col.casas) : String(val)
      display = fmt
      titulo = fmt
    } else {
      const bruto = String(val)
      const rotulo = col.mapaValores?.[bruto] ?? bruto
      display = rotulo
      titulo = rotulo
    }

    const imgIcon = (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="print:hidden">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    )
    const classeLink = `print-plain inline-flex items-center gap-1 cursor-pointer font-semibold underline underline-offset-2 theme-pa-link`

    if (col.key === 'pa') {
      const lista = componenteLinha(row)
      if (lista.length > 0) {
        display = (
          <div className="flex flex-col py-1">
            {lista.map((c, i) => {
              const chaveImg = String(c.codItem ?? '').trim()
              const componente = String(c.componente ?? '').trim()
              const temImg = !!chaveImg && paImgs.chaves.has(chaveImg)
              const texto = [chaveImg, componente].filter(Boolean).join(' — ')
              return (
                <span
                  key={c.id ?? i}
                  className={`empenho-linha empenho-nowrap block truncate py-1 ${i > 0 ? 'border-t theme-border-table' : ''}`}
                >
                  {temImg ? (
                    <button onClick={() => abrirImagem('PA', chaveImg, row)} title="Ver imagem do PA" className={classeLink}>
                      {imgIcon}{texto}
                    </button>
                  ) : (
                    texto || <span className="theme-text-muted">—</span>
                  )}
                </span>
              )
            })}
          </div>
        )
        return { display, titulo: '' }
      }
      const chave = String(row.pa ?? '').trim()
      if (chave && paImgs.chaves.has(chave)) {
        display = (
          <button onClick={() => abrirImagem('PA', chave, row)} title="Ver imagem do PA" className={classeLink}>
            {imgIcon}{String(val)}
          </button>
        )
      }
    }

    if (col.key === 'numOrdem') {
      const cod = String(row.codEstrutura ?? '').trim()
      if (cod && cmImgs.chaves.has(cod)) {
        display = (
          <button
            onClick={() => abrirImagem('CM', cod, row)}
            title="Ver imagem do CM"
            className={classeLink}
          >
            {imgIcon}{String(val)}
          </button>
        )
      }
    }

    if (col.key === 'produto') {
      const chave = `${String(row.codEstrutura ?? '').trim()}|${String(row.codRecurso ?? '').trim()}|${String(row.codAtiv ?? '').trim()}`
      const fe = protocoloLigacaoMap.get(chave)
      if (fe) {
        const protocoloHref = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/protocolo/ver/${fe.protocolo.id}?e=${encodeURIComponent(fe.estrutura.codEstrutura)}${fe.protocolo.codAtiv ? `&a=${encodeURIComponent(fe.protocolo.codAtiv)}` : ''}`
        display = (
          <a
            href={protocoloHref}
            title={`Ver protocolo ${fe.protocolo.nome ?? ''}`}
            className={classeLink}
          >
            <ProtocoloIcon />{String(val)}
          </a>
        )
      }
    }

    if (col.key === 'printColor') {
      const cod = String(row.codEstrutura ?? '').trim()
      if (cod) {
        const rotulo = val != null && val !== '' ? String(val) : 'Cores'
        display = (
          <button
            onClick={() => setCoresModal({ codEstrutura: cod, titulo: tituloImagem(row) })}
            title="Ver lista de cores"
            className="print-plain inline-flex items-center gap-1 cursor-pointer underline underline-offset-2 theme-pa-link"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="print:hidden">
              <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            {rotulo}
          </button>
        )
      }
    }

    if (col.key === 'docOk') {
      const v = String(val ?? '').trim().toUpperCase()
      if (v === 'S' || v === 'N') {
        const cor = v === 'S' ? 'theme-doc-sim' : 'theme-doc-nao'
        display = <span className={`font-semibold ${cor}`}>{v === 'S' ? 'SIM' : 'NÃO'}</span>
      }
    }

    return { display, titulo }
  }

  const alinhamentoCol = (col: ColDef) => {
    const al = col.align ?? (col.tipo === 'data' ? 'center' : col.tipo === 'numero' ? 'right' : 'left')
    const mono = col.tipo === 'numero' ? ' font-mono' : ''
    return (al === 'center' ? 'text-center' : al === 'right' ? 'text-right' : 'text-left') + mono
  }

  const setaAlteracao = (numOrdem: string) => {
    const alt = alteracoes.get(numOrdem)
    if (!alt) return null
    const dir = direcao(alt.ultima)
    return dir === 'antecipou'
      ? <span className="text-red-500">↑</span>
      : dir === 'adiou'
        ? <span className="text-green-500">↓</span>
        : <span className="theme-text-muted">→</span>
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">

      <div className="flex items-center gap-3 px-4 py-2 border-b theme-filter-bar">
        <span className="text-xs font-semibold uppercase tracking-widest theme-text-secondary">
          Filtros
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setFiltroNumOrdem('')}
            disabled={!filtroNumOrdem}
            title="Limpar filtro"
            className={`p-1 rounded transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed theme-header-btn ${
              filtroNumOrdem ? 'text-red-500' : 'theme-text-muted'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <input
            type="text"
            value={filtroNumOrdem}
            onChange={(e) => setFiltroNumOrdem(e.target.value)}
            placeholder="Ordem, cliente, produto..."
            title="Busca por Nº Ordem, cliente, produto, atividade ou estrutura (CM)"
            className="text-xs px-2 py-1 rounded w-52 theme-filter-input"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs theme-text-secondary">Abrir imagem:</span>
          <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
            <button
              onClick={() => setAbrirImagemFora(false)}
              title="Abrir no visualizador"
              className={`inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                !abrirImagemFora ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
              }`}
            >
              <VisualizadorIcon /> Visualizador
            </button>
            <button
              onClick={() => setAbrirImagemFora(true)}
              title="Abrir em nova aba"
              className={`inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                abrirImagemFora ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
              }`}
            >
              <NovaAbaIcon /> Nova aba
            </button>
          </div>

          <button
            onClick={imprimir}
            disabled={dadosFiltrados.length === 0}
            title="Imprimir a lista"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer theme-header-btn theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <PrinterIcon /> Imprimir
          </button>
        </div>
      </div>

      {!loading && !error && dados.length === 0 && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Nenhum registro encontrado para{' '}
          <strong className="ml-1">{recursoCode}</strong>.
        </div>
      )}

      {!loading && dados.length > 0 && dadosFiltrados.length === 0 && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Nenhum resultado encontrado para{' '}
          <strong className="ml-1">{filtroNumOrdem}</strong>.
        </div>
      )}

      {!loading && dadosFiltrados.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-1.5 text-xs theme-legenda">
          <span className="inline-block w-3 h-3 rounded theme-legenda-badge" />
          <span>Padrão de cor aprovado</span>
        </div>
      )}

      {!loading && dadosFiltrados.length > 0 && (
        <>
        <div className={`${styles.areaImpressao} hidden md:block flex-1 overflow-auto min-h-0`}>
          <div className="hidden print:block mb-2">
            <span className="text-base font-semibold">Programação — {recursoCode}</span>
            <span className="ml-2 text-xs">
              {dadosFiltrados.length > LIMITE_IMPRESSAO
                ? `primeiros ${dadosImpressao.length} de ${dadosFiltrados.length} registro(s)`
                : `${dadosImpressao.length} registro(s)`} · {moment().format('DD/MM/YYYY HH:mm')}
            </span>
          </div>
          <table className="tabela-fonte w-max min-w-full theme-table print:hidden">
            <thead>
              <tr>
                <th rowSpan={2} className="px-4 py-2 text-center border whitespace-nowrap theme-thead">#</th>
                <th rowSpan={2} className="px-3 py-2 text-center border whitespace-nowrap theme-thead print:hidden">Alt.</th>
                {colunas.map((g) => (
                  <th
                    key={g.grupo}
                    colSpan={g.cols.length}
                    className={`${g.cor} px-3 py-1.5 text-center border font-semibold uppercase tracking-wide text-white whitespace-nowrap theme-border-table print:hidden`}
                  >
                    {g.grupo}
                  </th>
                ))}
              </tr>
              <tr>
                {todasCols.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead ${
                      col.key === 'qtdProduzida' ? 'print:hidden' : ''
                    } ${col.key === 'produto' || col.key === 'descMaterial' ? 'print-truncate' : ''}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dadosPagina.map((row, idx) => {
                const pos = paginaAtual * TAMANHO_PAGINA + idx
                const alt = alteracoes.get(row.numOrdem)
                const trClass = row.padraoCor === 'S'
                  ? 'theme-row-highlight'
                  : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'
                const dir = alt ? direcao(alt.ultima) : null
                const seta = dir === 'antecipou'
                  ? <span className="text-red-500">↑</span>
                  : dir === 'adiou'
                    ? <span className="text-green-500">↓</span>
                    : <span className="theme-text-muted">→</span>
                return (
                  <tr key={row.id} className={trClass}>
                    <td className="px-4 py-2 text-center border font-mono theme-cell-index">{pos + 1}</td>
                    <td
                      className="px-3 py-2 text-center border whitespace-nowrap theme-border-table print:hidden"
                      title={alt ? resumoAlteracao(alt.ultima) : ''}
                    >
                      {alt ? (
                        <button
                          onClick={() => setModalOrdem(row.numOrdem)}
                          className="cursor-pointer inline-flex items-center gap-1 hover:underline"
                        >
                          <BellIcon /> {seta}
                        </button>
                      ) : (
                        <span className="theme-text-muted">—</span>
                      )}
                    </td>
                    {todasCols.map((col) => {
                      const { display, titulo } = valorCelula(col, row)
                      const ehEmpenho = col.key === 'codItem' || col.key === 'descMaterial' || col.key === 'pa'
                      return (
                        <td
                          key={col.key}
                          className={`border max-w-200px theme-border-table ${
                            ehEmpenho ? 'px-3 align-middle' : 'px-3 py-2 whitespace-nowrap truncate'
                          } ${alinhamentoCol(col)} ${col.key === 'qtdProduzida' ? 'print:hidden' : ''} ${col.key === 'produto' || col.key === 'descMaterial' ? 'print-truncate' : ''}`}
                          title={ehEmpenho ? undefined : titulo}
                        >
                          {display}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>

          <table className="print-table hidden print:table tabela-fonte w-full theme-table">
            <thead>
              <tr>
                <th className="px-3 py-1.5 text-center border font-medium theme-thead print-nowrap">#</th>
                {COLUNAS_IMPRESSAO.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-1.5 text-center border font-medium theme-thead ${
                      TRUNCAR_IMPRESSAO.has(col.key) ? 'print-truncate' : ''
                    } ${ESTREITO_IMPRESSAO.has(col.key) ? 'print-narrow' : ''} ${NOWRAP_IMPRESSAO.has(col.key) ? 'print-nowrap' : ''}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dadosImpressao.map((row, idx) => {
                const trClass = row.padraoCor === 'S'
                  ? 'theme-row-highlight'
                  : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'
                return (
                  <tr key={row.id} className={trClass}>
                    <td className="px-3 py-2 text-center border font-mono theme-cell-index print-nowrap">{idx + 1}</td>
                    {COLUNAS_IMPRESSAO.map((col) => {
                      const { display, titulo } = valorCelula(col, row)
                      return (
                        <td
                          key={col.key}
                          className={`px-3 py-2 border theme-border-table ${alinhamentoCol(col)} ${TRUNCAR_IMPRESSAO.has(col.key) ? 'print-truncate' : ''} ${ESTREITO_IMPRESSAO.has(col.key) ? 'print-narrow' : ''} ${NOWRAP_IMPRESSAO.has(col.key) ? 'print-nowrap' : ''}`}
                          title={titulo}
                        >
                          {display}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
          {dadosPagina.map((row) => {
            const alt = alteracoes.get(row.numOrdem)
            const aberto = expandidos.has(row.id)
            const paChave = String(row.pa ?? '').trim()
            const temImg = !!paChave && paImgs.chaves.has(paChave)
            const cmCod = String(row.codEstrutura ?? '').trim()
            const temCm = !!cmCod && cmImgs.chaves.has(cmCod)
            const protocoloChave = `${cmCod}|${String(row.codRecurso ?? '').trim()}|${String(row.codAtiv ?? '').trim()}`
            const protocoloLigacao = protocoloLigacaoMap.get(protocoloChave)
            const destaque = row.padraoCor === 'S'
            const txtPri = 'theme-text-primary'
            const txtMut = 'theme-text-muted'
            const txtSec = 'theme-text-secondary'
            return (
              <div
                key={row.id}
                className={`rounded-lg p-3 border theme-border-table ${destaque ? 'theme-row-highlight theme-card-highlight' : 'theme-modal'}`}
              >
                <div className="flex items-center gap-2">
                  {temCm ? (
                    <button
                      onClick={() => abrirImagem('CM', cmCod, row)}
                      title="Ver imagem do CM"
                      className="text-sm font-semibold underline underline-offset-2 cursor-pointer theme-pa-link"
                    >
                      OP {row.numOrdem}
                    </button>
                  ) : (
                    <span className={`text-sm font-semibold ${txtPri}`}>OP {row.numOrdem}</span>
                  )}
                  {alt && (
                    <button
                      onClick={() => setModalOrdem(row.numOrdem)}
                      title={resumoAlteracao(alt.ultima)}
                      className="inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BellIcon /> {setaAlteracao(row.numOrdem)}
                    </button>
                  )}
                  {(protocoloLigacao || temImg) && (
                    <div className="ml-auto flex items-center gap-2">
                      {protocoloLigacao && (
                        <a
                          href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/protocolo/ver/${protocoloLigacao.protocolo.id}?e=${encodeURIComponent(protocoloLigacao.estrutura.codEstrutura)}${protocoloLigacao.protocolo.codAtiv ? `&a=${encodeURIComponent(protocoloLigacao.protocolo.codAtiv)}` : ''}`}
                          title={`Ver protocolo ${protocoloLigacao.protocolo.nome ?? ''}`}
                          className="inline-flex items-center gap-1 text-xs cursor-pointer theme-pa-link"
                        >
                          <ProtocoloIcon />
                          {protocoloLigacao.protocolo.nome ?? 'Protocolo'}
                        </a>
                      )}
                      {temImg && (
                        <button
                          onClick={() => abrirImagem('PA', paChave, row)}
                          title="Ver imagem do PA"
                          className={`inline-flex items-center gap-1 text-xs cursor-pointer ${txtSec}`}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                          PA
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {todasCols.filter((c) => SUMARIO.has(c.key)).map((col) => (
                    <div key={col.key} className="flex flex-col min-w-0">
                      <dt className={txtMut}>{col.label}</dt>
                      <dd className={`${txtPri} truncate`}>{valorCelula(col, row).display}</dd>
                    </div>
                  ))}
                </dl>

                {aberto && (
                  <dl className="mt-2 pt-2 border-t theme-border-table grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    {todasCols
                      .filter((c) => !SUMARIO.has(c.key) && c.key !== 'numOrdem')
                      .map((col) => {
                        const ehEmpenho = col.key === 'codItem' || col.key === 'descMaterial' || col.key === 'pa'
                        return (
                          <div key={col.key} className="flex flex-col min-w-0">
                            <dt className={txtMut}>{col.label}</dt>
                            <dd className={`${txtPri} ${ehEmpenho ? '' : 'truncate'}`}>{valorCelula(col, row).display}</dd>
                          </div>
                        )
                      })}
                  </dl>
                )}

                <button
                  onClick={() => alternarExpandir(row.id)}
                  className={`mt-2 text-xs cursor-pointer hover:underline ${txtSec}`}
                >
                  {aberto ? 'Ver menos' : 'Ver mais'}
                </button>
              </div>
            )
          })}
        </div>

        {totalPaginas > 1 && (
          <div className="flex items-center gap-3 px-4 py-2 border-t text-xs theme-filter-bar theme-text-secondary print:hidden">
            <button
              onClick={() => setPagina((p) => Math.max(0, p - 1))}
              disabled={paginaAtual <= 0}
              className="px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ‹ Anterior
            </button>
            <span className="theme-text-muted">
              Página {paginaAtual + 1} de {totalPaginas}
            </span>
            <button
              onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
              disabled={paginaAtual >= totalPaginas - 1}
              className="px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Próxima ›
            </button>
            <span className="ml-auto theme-text-muted">
              {dadosFiltrados.length} registro(s)
            </span>
          </div>
        )}
        </>
      )}

      {modalOrdem && alteracoes.get(modalOrdem) && (
        <AlteracoesModal
          numOrdem={modalOrdem}
          recurso={recursoCode}
          historico={alteracoes.get(modalOrdem)!.historico}
          onClose={() => setModalOrdem(null)}
        />
      )}

      {viewer && (
        <ImagemViewer
          tipo={viewer.tipo}
          chave={viewer.chave}
          titulo={viewer.titulo}
          onClose={() => setViewer(null)}
        />
      )}

      {coresModal && (
        <CoresModal
          codEstrutura={coresModal.codEstrutura}
          titulo={coresModal.titulo}
          onClose={() => setCoresModal(null)}
        />
      )}
    </div>
  )
}

function ProgPageInner() {
  const searchParams = useSearchParams()
  const r = searchParams.get('r')
  const { setSelectedRecurso } = useRecurso()

  // Sincroniza URL → contexto (cobre back/forward do browser e carga direta por URL)
  useEffect(() => {
    setSelectedRecurso(r ? r.toUpperCase() : null)
  }, [r, setSelectedRecurso])

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <MobileRecursoSelect />
      {r
        ? <RecursoDetalhe key={r} recursoCode={r.toUpperCase()} />
        : <ProgMetroTable />
      }
    </div>
  )
}

export default function ProgPage() {
  return (
    <Suspense>
      <ProgPageInner />
    </Suspense>
  )
}
