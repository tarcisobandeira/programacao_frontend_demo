'use client'
/**
 * Página de gerenciamento de imagens: listagem paginada de Itens de Estoque (PA) e
 * Estruturas (CM) com upload, substituição, exclusão e visualização de imagens.
 * Acesso restrito a perfil IMAGENS ou ADMIN.
 * A aba ativa vem do segmento de rota: /imagem/pa ou /imagem/cm.
 */
import { useEffect, useState } from 'react'
import { useParams, notFound } from 'next/navigation'
import { useItensEstoque } from '@/hooks/useItensEstoque'
import { useEstrutura } from '@/hooks/useEstrutura'
import ImagemModal from '@/components/ImagemModal'
import AcoesImagem from '@/components/AcoesImagem'
import PerfilGuard from '@/components/PerfilGuard'
import { useImagensExistentes, type ImagemMeta } from '@/hooks/useImagensExistentes'
import { useRecurso } from '@/context/RecursoContext'
import { urlImagem } from '@/lib/baixarImagem'
import { fmtData } from '@/lib/formatarData'

const TAMANHOS = [50, 100, 200]

const CelulasAuditoria = ({ m }: { m?: ImagemMeta }) => {
  const traco = <span className="theme-text-muted">—</span>
  const base = 'px-2 py-2 border text-center theme-border-table'
  const dataInc = fmtData(m?.dataInclusao)
  const dataAlt = fmtData(m?.dataAlteracao)
  return (
    <>
      <td className={`${base} truncate`} title={m?.userInclusao ?? ''}>{m?.userInclusao || traco}</td>
      <td className={`${base} whitespace-nowrap`} title={dataInc ?? ''}>{dataInc ?? traco}</td>
      <td className={`${base} truncate`} title={m?.userAlteracao ?? ''}>{m?.userAlteracao || traco}</td>
      <td className={`${base} whitespace-nowrap`} title={dataAlt ?? ''}>{dataAlt ?? traco}</td>
    </>
  )
}

const CabecalhoAuditoria = () => {
  const th = 'px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead'
  return (
    <>
      <th className={`w-28 ${th}`}>Add. por</th>
      <th className={`w-32 ${th}`}>Add. em</th>
      <th className={`w-28 ${th}`}>Alt. por</th>
      <th className={`w-32 ${th}`}>Alt. em</th>
    </>
  )
}

type Aba = 'PA' | 'CM'
type ModalImg = { tipo: Aba; chave: string; titulo: string }

const ImgIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
)

export default function ImagensPage() {
  const { tipo } = useParams<{ tipo: string }>()
  const { abrirImagemFora } = useRecurso()
  const [modal, setModal] = useState<ModalImg | null>(null)

  const tipoUpper = tipo?.toUpperCase()
  if (tipoUpper !== 'PA' && tipoUpper !== 'CM') notFound()
  const aba = tipoUpper as Aba

  const verImagem = (t: Aba, chave: string, titulo: string) => {
    if (abrirImagemFora) window.open(urlImagem(t, chave), '_blank', 'noopener')
    else setModal({ tipo: t, chave, titulo })
  }

  // ---- PA ----
  const [paFiltro, setPaFiltro] = useState('')
  const [paBusca, setPaBusca] = useState('')
  const [paPage, setPaPage] = useState(0)
  const [paSize, setPaSize] = useState(50)

  // ---- CM ----
  const [cmFiltro, setCmFiltro] = useState('')
  const [cmBusca, setCmBusca] = useState('')
  const [cmPage, setCmPage] = useState(0)
  const [cmSize, setCmSize] = useState(50)

  useEffect(() => {
    const t = setTimeout(() => { setPaBusca(paFiltro); setPaPage(0) }, 300)
    return () => clearTimeout(t)
  }, [paFiltro])

  useEffect(() => {
    const t = setTimeout(() => { setCmBusca(cmFiltro); setCmPage(0) }, 300)
    return () => clearTimeout(t)
  }, [cmFiltro])

  const pa = useItensEstoque(paPage, paSize, paBusca, aba === 'PA')
  const cm = useEstrutura(cmPage, cmSize, cmBusca, aba === 'CM')

  const paImgs = useImagensExistentes('PA', aba === 'PA')
  const cmImgs = useImagensExistentes('CM', aba === 'CM')

  const ativo = aba === 'PA' ? pa : cm
  const filtro = aba === 'PA' ? paFiltro : cmFiltro
  const setFiltro = aba === 'PA' ? setPaFiltro : setCmFiltro
  const page = aba === 'PA' ? paPage : cmPage
  const setPage = aba === 'PA' ? setPaPage : setCmPage
  const size = aba === 'PA' ? paSize : cmSize
  const setSize = aba === 'PA' ? setPaSize : setCmSize

  const rotulo = aba === 'PA' ? 'Itens de Estoque' : 'Estruturas'
  const placeholder = aba === 'PA'
    ? 'Buscar por código, descrição ou apelido'
    : 'Buscar por código, descrição, cliente ou produto'

  const { totalElements, totalPages, loading, error } = ativo

  return (
    <PerfilGuard perfis={['IMAGENS', 'ADMIN']}>
    <div className="flex flex-col flex-1 min-h-0">

      <div className="flex items-center gap-3 px-4 py-2 border-b theme-filter-bar">
        <span className="text-xs font-semibold uppercase tracking-widest theme-text-secondary">
          {rotulo}
        </span>
        {!loading && !error && (
          <span className="text-xs theme-text-muted">{totalElements} item(ns)</span>
        )}

        <input
          type="text"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder={placeholder}
          className="ml-auto text-xs px-2 py-1 rounded w-72 theme-filter-input"
        />
      </div>

      {loading && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Carregando...
        </div>
      )}

      {error && (
        <div className="flex flex-1 items-center justify-center text-sm text-red-400">
          Erro: {error}
        </div>
      )}

      {!loading && !error && ativo.itens.length === 0 && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Nenhum item encontrado.
        </div>
      )}

      {/* Tabela PA */}
      {aba === 'PA' && !loading && pa.itens.length > 0 && (
        <div className="flex-1 overflow-auto min-h-0">
          <table className="tabela-fonte w-full table-fixed theme-table">
            <thead>
              <tr>
                <th className="w-12 px-2 py-2 text-center border whitespace-nowrap theme-thead">#</th>
                <th className="w-32 px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Cód. Item</th>
                <th className="px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Descrição</th>
                <th className="w-20 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Status</th>
                <th className="w-28 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Apelido</th>
                <CabecalhoAuditoria />
                <th className="w-20 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Imagem</th>
                <th className="w-72 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pa.itens.map((it, idx) => (
                <tr key={it.codItem} className={idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                  <td className="px-2 py-2 text-center border font-mono theme-cell-index">
                    {paPage * paSize + idx + 1}
                  </td>
                  <td className="px-3 py-2 border whitespace-nowrap theme-border-table" title={it.codItem}>{it.codItem}</td>
                  <td className="px-3 py-2 border truncate theme-border-table" title={it.descricao}>{it.descricao}</td>
                  <td className="px-2 py-2 border whitespace-nowrap text-center theme-border-table">{it.status}</td>
                  <td className="px-2 py-2 border truncate theme-border-table" title={it.apelido ?? ''}>
                    {it.apelido || <span className="theme-text-muted">—</span>}
                  </td>
                  <CelulasAuditoria m={paImgs.meta.get(it.codItem.trim())} />
                  <td className="px-3 py-2 border text-center theme-border-table">
                    <button
                      onClick={() => verImagem('PA', it.codItem, it.codItem)}
                      disabled={!paImgs.chaves.has(it.codItem)}
                      title={paImgs.chaves.has(it.codItem) ? 'Ver imagem' : 'Sem imagem'}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ImgIcon /> Ver
                    </button>
                  </td>
                  <td className="px-3 py-2 border text-center whitespace-nowrap theme-border-table">
                    <AcoesImagem
                      tipo="PA"
                      chave={it.codItem}
                      temImagem={paImgs.chaves.has(it.codItem)}
                      onChange={paImgs.recarregar}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tabela CM */}
      {aba === 'CM' && !loading && cm.itens.length > 0 && (
        <div className="flex-1 overflow-auto min-h-0">
          <table className="tabela-fonte w-full table-fixed theme-table">
            <thead>
              <tr>
                <th className="w-12 px-2 py-2 text-center border whitespace-nowrap theme-thead">#</th>
                <th className="w-32 px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">CM</th>
                <th className="px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Descrição</th>
                <th className="w-32 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Cliente</th>
                <th className="w-28 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Produto</th>
                <CabecalhoAuditoria />
                <th className="w-20 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Imagem</th>
                <th className="w-72 px-2 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Ações</th>
              </tr>
            </thead>
            <tbody>
              {cm.itens.map((it, idx) => (
                <tr key={it.codEstrutura} className={idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                  <td className="px-2 py-2 text-center border font-mono theme-cell-index">
                    {cmPage * cmSize + idx + 1}
                  </td>
                  <td className="px-3 py-2 border whitespace-nowrap theme-border-table" title={it.codEstrutura}>{it.codEstrutura}</td>
                  <td className="px-3 py-2 border truncate theme-border-table" title={it.descricao}>{it.descricao}</td>
                  <td className="px-2 py-2 border truncate theme-border-table" title={it.nomeCliente}>{it.nomeCliente}</td>
                  <td className="px-2 py-2 border truncate theme-border-table" title={it.tipoProduto}>{it.tipoProduto}</td>
                  <CelulasAuditoria m={cmImgs.meta.get(it.codEstrutura.trim())} />
                  <td className="px-3 py-2 border text-center theme-border-table">
                    <button
                      onClick={() => verImagem('CM', it.codEstrutura, it.codEstrutura)}
                      disabled={!cmImgs.chaves.has(it.codEstrutura)}
                      title={cmImgs.chaves.has(it.codEstrutura) ? 'Ver imagem' : 'Sem imagem'}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ImgIcon /> Ver
                    </button>
                  </td>
                  <td className="px-3 py-2 border text-center whitespace-nowrap theme-border-table">
                    <AcoesImagem
                      tipo="CM"
                      chave={it.codEstrutura}
                      temImagem={cmImgs.chaves.has(it.codEstrutura)}
                      onChange={cmImgs.recarregar}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginação */}
      {!error && totalPages > 0 && (
        <div className="flex items-center gap-3 px-4 py-2 border-t text-xs theme-filter-bar theme-text-secondary">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page <= 0}
              className="px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ‹ Anterior
            </button>
            <span className="theme-text-muted">
              Página {page + 1} de {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Próxima ›
            </button>
          </div>

          <label className="ml-auto flex items-center gap-1">
            <span className="theme-text-muted">Por página:</span>
            <select
              value={size}
              onChange={(e) => { setSize(Number(e.target.value)); setPage(0) }}
              className="px-1.5 py-1 rounded theme-filter-input"
            >
              {TAMANHOS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {modal && (
        <ImagemModal
          tipo={modal.tipo}
          chave={modal.chave}
          titulo={modal.titulo}
          onClose={() => setModal(null)}
        />
      )}
    </div>
    </PerfilGuard>
  )
}
