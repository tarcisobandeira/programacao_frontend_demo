'use client'
/**
 * Página de gestão de Protocolos: lista e gerencia Protocolos, Modelos e Ligações
 * com busca, seleção, edição, duplicação e exclusão por aba.
 * A aba ativa é persistida em ?tab= na URL e em sessionStorage para sub-páginas.
 */
import { Suspense, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useProtocolos } from '@/hooks/useProtocolos'
import { useModelos } from '@/hooks/useModelos'
import { useProtocoloEstruturas } from '@/hooks/useProtocoloEstruturas'
import { useSeqCores } from '@/hooks/useSeqCores'
import { Protocolo } from '@/types/Protocolo'
import { Modelo } from '@/types/Modelo'
import { ProtocoloEstrutura } from '@/types/ProtocoloEstrutura'
import { SeqCores } from '@/types/SeqCores'
import ModeloModal from '@/components/ModeloModal'
import ProtocoloEstruturasModal from '@/components/ProtocoloEstruturasModal'
import { fmtData } from '@/lib/formatarData'

type Aba = 'Protocolo' | 'Modelo' | 'Ligação' | 'Seq. Cores'

const TAB_PARAM: Record<string, Aba> = {
  protocolo: 'Protocolo',
  modelo: 'Modelo',
  ligacao: 'Ligação',
  seq: 'Seq. Cores',
}

function ProtocoloPageInner() {
  const { usuario, logado } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const protocolos = useProtocolos()
  const modelos = useModelos()
  const ligacoes = useProtocoloEstruturas()
  const seqCores = useSeqCores()

  const [montado, setMontado] = useState(false)
  const aba = (TAB_PARAM[searchParams.get('tab') ?? ''] ?? 'Protocolo') as Aba
  const [protocolosel, setProtocolosel] = useState<Protocolo | null>(null)
  const [modelosel, setModelosel] = useState<Modelo | null>(null)
  const [ligacoesSel, setLigacoesSel] = useState<ProtocoloEstrutura[]>([])
  const [seqSel, setSeqSel] = useState<SeqCores | null>(null)
  const [buscaProtocolo, setBuscaProtocolo] = useState('')
  const [buscaModelo, setBuscaModelo] = useState('')
  const [buscaLigacao, setBuscaLigacao] = useState('')
  const [buscaSeq, setBuscaSeq] = useState('')
  const [modalModelo, setModalModelo] = useState<{ modelo: Modelo | null } | null>(null)
  const [modalAdicionarLigacao, setModalAdicionarLigacao] = useState(false)
  const [modalEstruturas, setModalEstruturas] = useState<{ protocolo: Protocolo; estruturas: ProtocoloEstrutura[] } | null>(null)
  const [buscaEstruturas, setBuscaEstruturas] = useState('')
  const [confirmExcluir, setConfirmExcluir] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [avisoLigacoes, setAvisoLigacoes] = useState(false)

  useEffect(() => setMontado(true), [])

  const podeAcessar = usuario?.perfil === 'PROTOCOLOS' || usuario?.perfil === 'ADMIN'

  useEffect(() => {
    if (montado && (!logado || !podeAcessar)) {
      router.replace('/')
    }
  }, [montado, logado, podeAcessar, router])

  useEffect(() => {
    setProtocolosel(null)
    setModelosel(null)
    setLigacoesSel([])
    setSeqSel(null)
  }, [aba])

  if (!montado) return null
  if (!logado || !podeAcessar) return null

  const estaEmProtocolo = aba === 'Protocolo'
  const estaEmModelo = aba === 'Modelo'
  const estaEmLigacao = aba === 'Ligação'
  const estaEmSeq = aba === 'Seq. Cores'

  const selecionado = estaEmProtocolo ? protocolosel : estaEmModelo ? modelosel : estaEmSeq ? seqSel : (ligacoesSel[0] ?? null)
  const loading = estaEmProtocolo ? protocolos.loading : estaEmModelo ? modelos.loading : estaEmSeq ? seqCores.loading : ligacoes.loading
  const error   = estaEmProtocolo ? protocolos.error  : estaEmModelo ? modelos.error  : estaEmSeq ? seqCores.error  : ligacoes.error

  const busca    = estaEmProtocolo ? buscaProtocolo  : estaEmModelo ? buscaModelo  : estaEmSeq ? buscaSeq  : buscaLigacao
  const setBusca = estaEmProtocolo ? setBuscaProtocolo : estaEmModelo ? setBuscaModelo : estaEmSeq ? setBuscaSeq : setBuscaLigacao

  const ligacoesPorProtocolo = new Map<number, ProtocoloEstrutura[]>()
  for (const l of ligacoes.dados) {
    const arr = ligacoesPorProtocolo.get(l.protocolo.id) ?? []
    arr.push(l)
    ligacoesPorProtocolo.set(l.protocolo.id, arr)
  }

  const filtradosProtocolo = buscaProtocolo.trim()
    ? protocolos.dados.filter((p) => {
        const t = buscaProtocolo.toLowerCase()
        return (
          p.nome?.toLowerCase().includes(t) ||
          p.codRecurso?.toLowerCase().includes(t) ||
          p.criadoPor?.toLowerCase().includes(t) ||
          p.alteradoPor?.toLowerCase().includes(t) ||
          p.codAtiv?.toLowerCase().includes(t) ||
          (ligacoesPorProtocolo.get(p.id) ?? []).some((l) => l.estrutura.codEstrutura.toLowerCase().includes(t))
        )
      })
    : protocolos.dados

  const filtradosModelo = buscaModelo.trim()
    ? modelos.dados.filter((m) => {
        const t = buscaModelo.toLowerCase()
        return (
          m.nome?.toLowerCase().includes(t) ||
          m.criadoPor?.toLowerCase().includes(t) ||
          m.alteradoPor?.toLowerCase().includes(t)
        )
      })
    : modelos.dados

  const filtradosLigacao = buscaLigacao.trim()
    ? ligacoes.dados.filter((l) => {
        const t = buscaLigacao.toLowerCase()
        return (
          l.protocolo.nome?.toLowerCase().includes(t) ||
          l.protocolo.codRecurso?.toLowerCase().includes(t) ||
          l.estrutura.codEstrutura.toLowerCase().includes(t) ||
          l.estrutura.descricao?.toLowerCase().includes(t)
        )
      })
    : ligacoes.dados

  const handleAdicionar = () => {
    if (estaEmProtocolo) router.push('/protocolo/nova')
    else if (estaEmModelo) setModalModelo({ modelo: null })
    else if (estaEmSeq) router.push('/protocolo/seq/novo')
    else setModalAdicionarLigacao(true)
  }

  const handleDuplicar = () => {
    if (!protocolosel) return
    let gruposBase: unknown[] = []
    try { gruposBase = JSON.parse(protocolosel.corpo ?? '')?.grupos ?? [] } catch { /* corpo inválido */ }
    sessionStorage.setItem('protocolo-duplicar', JSON.stringify({
      grupos: gruposBase,
      nome: protocolosel.nome ?? '',
      codRecurso: protocolosel.codRecurso ?? '',
      codAtiv: protocolosel.codAtiv ?? null,
    }))
    router.push('/protocolo/nova')
  }

  const handleEditar = () => {
    if (!selecionado || estaEmLigacao) return
    if (estaEmProtocolo) {
      sessionStorage.setItem('protocolo-editar', String(protocolosel!.id))
      router.push(`/protocolo/${protocolosel!.id}`)
    } else if (estaEmSeq) router.push(`/protocolo/seq/${seqSel!.id}?codEstrutura=${encodeURIComponent(seqSel!.codEstrutura)}&codRecurso=${encodeURIComponent(seqSel!.codRecurso)}`)
    else setModalModelo({ modelo: modelosel })
  }

  const handleExcluir = () => {
    if (estaEmLigacao ? ligacoesSel.length === 0 : !selecionado) return
    if (estaEmProtocolo && protocolosel) {
      const temLigacao = ligacoes.dados.some((l) => l.protocolo.id === protocolosel.id)
      if (temLigacao) { setAvisoLigacoes(true); return }
    }
    setConfirmExcluir(true)
  }

  const confirmarExcluirSeq = async () => {
    if (!seqSel) return
    setExcluindo(true)
    try {
      const res = await apiFetch(`/seq/${seqSel.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setSeqSel(null)
      seqCores.recarregar()
    } catch {
      // silencioso
    } finally {
      setExcluindo(false)
      setConfirmExcluir(false)
    }
  }

  const confirmarExcluir = async () => {
    if (!selecionado) return
    setExcluindo(true)
    try {
      if (estaEmProtocolo && protocolosel) {
        const res = await apiFetch(`/protocolo/${protocolosel.id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error()
        setProtocolosel(null)
        protocolos.recarregar()
      } else if (estaEmModelo && modelosel) {
        const res = await apiFetch(`/modelo/ativo/${modelosel.id}`, { method: 'POST' })
        if (!res.ok) throw new Error()
        setModelosel(null)
        modelos.recarregar()
      } else if (estaEmLigacao && ligacoesSel.length > 0) {
        for (const l of ligacoesSel) {
          const res = await apiFetch(`/pe/${l.id}`, { method: 'DELETE' })
          if (!res.ok) throw new Error()
        }
        setLigacoesSel([])
        ligacoes.recarregar()
      }
    } catch {
      // silencioso — mantém modal aberto para o usuário tentar de novo
    } finally {
      setExcluindo(false)
      setConfirmExcluir(false)
    }
  }

  const handleSelecionarProtocolo = (p: Protocolo)          => setProtocolosel(protocolosel?.id === p.id ? null : p)
  const handleAbrirProtocolo      = (p: Protocolo)          => router.push(`/protocolo/${p.id}`)
  const handleSelecionarModelo    = (m: Modelo)              => setModelosel(modelosel?.id === m.id ? null : m)
  const handleSelecionarLigacao   = (l: ProtocoloEstrutura)  => setLigacoesSel((prev) =>
    prev.some((x) => x.id === l.id) ? prev.filter((x) => x.id !== l.id) : [...prev, l]
  )

  const filtradosSeq = buscaSeq.trim()
    ? seqCores.dados.filter((s) => {
        const t = buscaSeq.toLowerCase()
        return s.codEstrutura.toLowerCase().includes(t) || s.codRecurso.toLowerCase().includes(t)
      })
    : seqCores.dados

  const contagem = estaEmProtocolo ? filtradosProtocolo.length : estaEmModelo ? filtradosModelo.length : estaEmSeq ? filtradosSeq.length : filtradosLigacao.length

  const placeholder = 'Filtrar'
  const rotulo      = estaEmProtocolo ? 'protocolo(s)' : estaEmModelo ? 'modelo(s)' : estaEmSeq ? 'sequenciamento(s)' : 'ligação(ões)'
  const vazio       = estaEmProtocolo ? 'Nenhum protocolo encontrado.' : estaEmModelo ? 'Nenhum modelo encontrado.' : estaEmSeq ? 'Nenhum sequenciamento encontrado.' : 'Nenhuma ligação encontrada.'

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Barra de ações */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b theme-filter-bar">

        <button
          onClick={handleAdicionar}
          className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
        >
          + Adicionar
        </button>
        {!estaEmLigacao && (
          <button
            onClick={handleEditar}
            disabled={!selecionado}
            className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Editar
          </button>
        )}
        {estaEmProtocolo && (
          <button
            onClick={handleDuplicar}
            disabled={!protocolosel}
            className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Duplicar
          </button>
        )}
        <button
          onClick={handleExcluir}
          disabled={estaEmLigacao ? ligacoesSel.length === 0 : !selecionado}
          className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle text-red-500 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {estaEmLigacao && ligacoesSel.length > 1 ? `Excluir (${ligacoesSel.length})` : 'Excluir'}
        </button>

        {estaEmLigacao && (
          <button
            onClick={() => {
              const todosSelec = filtradosLigacao.every((l) => ligacoesSel.some((x) => x.id === l.id))
              setLigacoesSel(todosSelec ? [] : filtradosLigacao)
            }}
            className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary"
          >
            {filtradosLigacao.every((l) => ligacoesSel.some((x) => x.id === l.id)) && filtradosLigacao.length > 0
              ? 'Desmarcar todos'
              : 'Selecionar todos'}
          </button>
        )}

        <div className="w-px h-5 theme-border-table border-l mx-1" />

        <input
          type="text"
          value={busca}
          onChange={(e) => { setBusca(e.target.value); setProtocolosel(null); setModelosel(null); setLigacoesSel([]) }}
          placeholder={placeholder}
          className="text-xs px-2 py-1 rounded w-48 theme-filter-input"
        />

        {!loading && (
          <span className="text-xs theme-text-muted">{contagem} {rotulo}</span>
        )}
      </div>

      {loading && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">Carregando...</div>
      )}
      {error && (
        <div className="flex flex-1 items-center justify-center text-sm text-red-500">Erro: {error}</div>
      )}

      {!loading && !error && (
        <>
          {/* ===== PROTOCOLO ===== */}
          {estaEmProtocolo && (
            <>
              <div className="hidden md:block flex-1 overflow-auto min-h-0">
                <table className="tabela-fonte w-full theme-table">
                  <thead>
                    <tr>
                      {['Código', 'Recurso', 'Cód. Estrutura', 'Atividade', 'Criado por', 'Criado em', 'Alterado por', 'Alterado em'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtradosProtocolo.slice(0, 100).map((p, idx) => {
                      const sel = protocolosel?.id === p.id
                      return (
                        <tr
                          key={p.id}
                          onClick={() => handleSelecionarProtocolo(p)}
                          onDoubleClick={() => handleAbrirProtocolo(p)}
                          className={`cursor-pointer ${sel ? 'theme-toggle-btn-active' : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}`}
                        >
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{p.nome ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary font-medium">{p.codRecurso ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table font-mono theme-text-primary">
                            {(() => {
                              const pes = ligacoesPorProtocolo.get(p.id) ?? []
                              if (pes.length === 0) return '—'
                              if (pes.length === 1) return pes[0].estrutura.codEstrutura
                              return (
                                <button
                                  onClick={(e) => { e.stopPropagation(); setModalEstruturas({ protocolo: p, estruturas: pes }) }}
                                  className="text-xs underline cursor-pointer theme-pa-link"
                                >
                                  {pes.length} estruturas
                                </button>
                              )
                            })()}
                          </td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{p.codAtiv ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{p.criadoPor ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(p.criadoEm) ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{p.alteradoPor ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(p.alteradoEm) ?? '—'}</td>
                        </tr>
                      )
                    })}
                    {filtradosProtocolo.length === 0 && (
                      <tr><td colSpan={8} className="px-3 py-6 text-center text-sm theme-text-muted border theme-border-table">{vazio}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
                {filtradosProtocolo.map((p) => {
                  const sel = protocolosel?.id === p.id
                  return (
                    <div key={p.id} onClick={() => handleSelecionarProtocolo(p)}
                      className={`rounded-lg p-3 border cursor-pointer ${sel ? 'theme-toggle-btn-active' : 'theme-border-table theme-modal'}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold theme-text-primary">{p.codRecurso ?? '—'}</span>
                        <span className="ml-auto text-xs theme-text-muted">{p.nome ?? '—'}</span>
                      </div>
                      <div className="mt-1 text-xs theme-text-muted">
                        {p.criadoPor ? `Criado por ${p.criadoPor}` : ''}
                        {p.criadoEm ? ` · ${fmtData(p.criadoEm)}` : ''}
                      </div>
                    </div>
                  )
                })}
                {filtradosProtocolo.length === 0 && <div className="text-center text-sm theme-text-muted py-6">{vazio}</div>}
              </div>
            </>
          )}

          {/* ===== MODELO ===== */}
          {estaEmModelo && (
            <>
              <div className="hidden md:block flex-1 overflow-auto min-h-0">
                <table className="tabela-fonte w-full theme-table">
                  <thead>
                    <tr>
                      {['Nome', 'Criado por', 'Criado em', 'Alterado por', 'Alterado em'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtradosModelo.slice(0, 100).map((m, idx) => {
                      const sel = modelosel?.id === m.id
                      return (
                        <tr
                          key={m.id}
                          onClick={() => handleSelecionarModelo(m)}
                          onDoubleClick={() => setModalModelo({ modelo: m })}
                          className={`cursor-pointer ${sel ? 'theme-toggle-btn-active' : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}`}
                        >
                          <td className="px-3 py-2 border theme-border-table theme-text-primary font-medium">{m.nome ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{m.criadoPor ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(m.criadoEm) ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{m.alteradoPor ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(m.alteradoEm) ?? '—'}</td>
                        </tr>
                      )
                    })}
                    {filtradosModelo.length === 0 && (
                      <tr><td colSpan={5} className="px-3 py-6 text-center text-sm theme-text-muted border theme-border-table">{vazio}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
                {filtradosModelo.map((m) => {
                  const sel = modelosel?.id === m.id
                  return (
                    <div key={m.id} onClick={() => handleSelecionarModelo(m)} onDoubleClick={() => setModalModelo({ modelo: m })}
                      className={`rounded-lg p-3 border cursor-pointer ${sel ? 'theme-toggle-btn-active' : 'theme-border-table theme-modal'}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold theme-text-primary">{m.nome ?? '—'}</span>
                        <span className="ml-auto text-xs theme-text-muted">#{m.id}</span>
                      </div>
                      <div className="mt-1 text-xs theme-text-muted">
                        {m.criadoPor ? `Criado por ${m.criadoPor}` : ''}
                        {m.criadoEm ? ` · ${fmtData(m.criadoEm)}` : ''}
                      </div>
                    </div>
                  )
                })}
                {filtradosModelo.length === 0 && <div className="text-center text-sm theme-text-muted py-6">{vazio}</div>}
              </div>
            </>
          )}

          {/* ===== SEQ. CORES ===== */}
          {estaEmSeq && (
            <>
              <div className="hidden md:block flex-1 overflow-auto min-h-0">
                <table className="tabela-fonte w-full theme-table">
                  <thead>
                    <tr>
                      {['Cód. Estrutura', 'Recurso', 'Criado por', 'Criado em', 'Alterado por', 'Alterado em'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtradosSeq.map((s, idx) => {
                      const sel = seqSel?.id === s.id
                      return (
                        <tr
                          key={s.id}
                          onClick={() => setSeqSel(seqSel?.id === s.id ? null : s)}
                          onDoubleClick={() => router.push(`/protocolo/seq/${s.id}?codEstrutura=${encodeURIComponent(s.codEstrutura)}&codRecurso=${encodeURIComponent(s.codRecurso)}`)}
                          className={`cursor-pointer ${sel ? 'theme-toggle-btn-active' : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}`}
                        >
                          <td className="px-3 py-2 border theme-border-table font-mono theme-text-primary">{s.codEstrutura}</td>
                          <td className="px-3 py-2 border theme-border-table font-medium theme-text-primary">{s.codRecurso}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{s.userInclusao ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(s.dataInclusao) ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{s.userAlteracao ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-primary">{fmtData(s.dataAlteracao) ?? '—'}</td>
                        </tr>
                      )
                    })}
                    {filtradosSeq.length === 0 && (
                      <tr><td colSpan={6} className="px-3 py-6 text-center text-sm theme-text-muted border theme-border-table">{vazio}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
                {filtradosSeq.map((s) => {
                  const sel = seqSel?.id === s.id
                  return (
                    <div key={s.id} onClick={() => setSeqSel(seqSel?.id === s.id ? null : s)} onDoubleClick={() => router.push(`/protocolo/seq/${s.id}?codEstrutura=${encodeURIComponent(s.codEstrutura)}&codRecurso=${encodeURIComponent(s.codRecurso)}`)}
                      className={`rounded-lg p-3 border cursor-pointer ${sel ? 'theme-toggle-btn-active' : 'theme-border-table theme-modal'}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono theme-text-primary">{s.codEstrutura}</span>
                        <span className="ml-auto text-xs font-medium theme-text-primary">{s.codRecurso}</span>
                      </div>
                      <div className="mt-1 text-xs theme-text-muted">
                        {s.userInclusao ? `Criado por ${s.userInclusao}` : ''}
                        {s.dataInclusao ? ` · ${fmtData(s.dataInclusao)}` : ''}
                      </div>
                    </div>
                  )
                })}
                {filtradosSeq.length === 0 && <div className="text-center text-sm theme-text-muted py-6">{vazio}</div>}
              </div>
            </>
          )}

          {/* ===== LIGAÇÃO ===== */}
          {estaEmLigacao && (
            <>
              <div className="hidden md:block flex-1 overflow-auto min-h-0">
                <table className="tabela-fonte w-full theme-table">
                  <thead>
                    <tr>
                      {['Código', 'Recurso', 'Cód. Estrutura', 'Descrição'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtradosLigacao.slice(0, 100).map((l, idx) => {
                      const sel = ligacoesSel.some((x) => x.id === l.id)
                      return (
                        <tr
                          key={l.id}
                          onClick={() => handleSelecionarLigacao(l)}
                          className={`cursor-pointer ${sel ? 'theme-toggle-btn-active' : idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}`}
                        >
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{l.protocolo.nome ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary font-medium">{l.protocolo.codRecurso ?? '—'}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary font-medium">{l.estrutura.codEstrutura}</td>
                          <td className="px-3 py-2 border theme-border-table theme-text-primary">{l.estrutura.descricao ?? '—'}</td>
                        </tr>
                      )
                    })}
                    {filtradosLigacao.length === 0 && (
                      <tr><td colSpan={4} className="px-3 py-6 text-center text-sm theme-text-muted border theme-border-table">{vazio}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
                {filtradosLigacao.map((l) => {
                  const sel = ligacoesSel.some((x) => x.id === l.id)
                  return (
                    <div key={l.id} onClick={() => handleSelecionarLigacao(l)}
                      className={`rounded-lg p-3 border cursor-pointer ${sel ? 'theme-toggle-btn-active' : 'theme-border-table theme-modal'}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold theme-text-primary">{l.estrutura.codEstrutura}</span>
                        <span className="ml-auto text-xs theme-text-muted">{l.protocolo.nome ?? '—'}</span>
                      </div>
                      <div className="mt-1 text-xs theme-text-muted">
                        {l.protocolo.codRecurso ?? ''}{l.estrutura.descricao ? ` · ${l.estrutura.descricao}` : ''}
                      </div>
                    </div>
                  )
                })}
                {filtradosLigacao.length === 0 && <div className="text-center text-sm theme-text-muted py-6">{vazio}</div>}
              </div>
            </>
          )}
        </>
      )}

      {/* Aviso: protocolo possui ligações — não pode excluir */}
      {avisoLigacoes && protocolosel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-lg shadow-xl theme-modal overflow-hidden"
          >
            <div className="px-5 py-4 border-b theme-border-table">
              <p className="text-sm font-semibold theme-text-primary">Não é possível excluir este protocolo</p>
              <p className="mt-2 text-xs theme-text-secondary">
                O protocolo <span className="font-medium theme-text-primary">{protocolosel.nome ?? protocolosel.codRecurso}</span> possui estruturas vinculadas.
                Remova todas as ligações antes de excluí-lo.
              </p>
              <p className="mt-1 text-xs theme-text-muted">
                As ligações podem ser removidas na aba <span className="font-medium">Ligação</span>.
              </p>
            </div>
            <div className="flex justify-end px-5 py-3">
              <button
                onClick={() => setAvisoLigacoes(false)}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {confirmExcluir && (estaEmLigacao ? ligacoesSel.length > 0 : !!selecionado) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-lg shadow-xl theme-modal overflow-hidden"
          >
            <div className="px-5 py-4 border-b theme-border-table">
              <p className="text-sm font-semibold theme-text-primary">
                Excluir {estaEmProtocolo ? 'protocolo' : estaEmModelo ? 'modelo' : ligacoesSel.length > 1 ? `${ligacoesSel.length} ligações` : 'ligação'}?
              </p>
              <p className="mt-1 text-xs theme-text-secondary">
                {estaEmProtocolo
                  ? `O protocolo do recurso "${protocolosel?.codRecurso}" será removido permanentemente.`
                  : estaEmModelo
                  ? `O modelo "${modelosel?.nome}" será desativado.`
                  : ligacoesSel.length === 1
                    ? `A ligação entre "${ligacoesSel[0]?.protocolo.nome}" e "${ligacoesSel[0]?.estrutura.codEstrutura}" será removida.`
                    : `${ligacoesSel.length} ligações serão removidas permanentemente.`}
              </p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3">
              <button
                onClick={() => setConfirmExcluir(false)}
                disabled={excluindo}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarExcluir}
                disabled={excluindo}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer bg-red-600 text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {excluindo
                  ? (estaEmProtocolo ? 'Excluindo...' : estaEmModelo ? 'Desativando...' : 'Removendo...')
                  : (estaEmProtocolo ? 'Excluir' : estaEmModelo ? 'Desativar' : 'Remover')}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalEstruturas && (() => {
        const filtrados = buscaEstruturas.trim()
          ? modalEstruturas.estruturas.filter((pe) =>
              pe.estrutura.codEstrutura.toLowerCase().includes(buscaEstruturas.toLowerCase()) ||
              (pe.estrutura.descricao ?? '').toLowerCase().includes(buscaEstruturas.toLowerCase())
            )
          : modalEstruturas.estruturas
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-lg shadow-xl theme-modal overflow-hidden flex flex-col"
            style={{ maxHeight: '80vh' }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table">
                <span className="text-sm font-semibold theme-text-primary">
                  Cód. Estrutura — {modalEstruturas.protocolo.nome ?? modalEstruturas.protocolo.codRecurso}
                </span>
                <button
                  onClick={() => { setModalEstruturas(null); setBuscaEstruturas('') }}
                  className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn text-xs"
                >✕</button>
              </div>
              <div className="px-3 py-2 border-b theme-border-table">
                <input
                  type="text"
                  value={buscaEstruturas}
                  onChange={(e) => setBuscaEstruturas(e.target.value)}
                  placeholder="Buscar..."
                  autoFocus
                  className="w-full text-xs px-2 py-1.5 rounded theme-filter-input"
                />
              </div>
              <div className="overflow-y-auto divide-y theme-border-table" style={{ maxHeight: 'calc(80vh - 96px)' }}>
                {filtrados.length === 0 && (
                  <p className="px-4 py-4 text-xs text-center theme-text-muted">Nenhum resultado.</p>
                )}
                {filtrados.map((pe) => (
                  <div key={pe.id} className="flex items-center gap-2 px-4 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-mono theme-text-primary">{pe.estrutura.codEstrutura}</p>
                      {pe.estrutura.descricao && (
                        <p className="text-xs theme-text-muted mt-0.5">{pe.estrutura.descricao}</p>
                      )}
                    </div>
                    <button
                      onClick={() => navigator.clipboard.writeText(pe.estrutura.codEstrutura)}
                      title="Copiar código"
                      className="shrink-0 p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {modalAdicionarLigacao && (
        <ProtocoloEstruturasModal
          protocolos={protocolos.dados}
          onClose={() => setModalAdicionarLigacao(false)}
          onSalvo={() => { ligacoes.recarregar(); setModalAdicionarLigacao(false) }}
        />
      )}

      {modalModelo !== undefined && modalModelo !== null && (
        <ModeloModal
          modelo={modalModelo.modelo}
          onClose={() => setModalModelo(null)}
          onSalvo={() => { modelos.recarregar(); setModelosel(null) }}
        />
      )}


      {confirmExcluir && estaEmSeq && seqSel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-lg shadow-xl theme-modal overflow-hidden">
            <div className="px-5 py-4 border-b theme-border-table">
              <p className="text-sm font-semibold theme-text-primary">Excluir sequenciamento?</p>
              <p className="mt-1 text-xs theme-text-secondary">
                O sequenciamento de <span className="font-medium theme-text-primary">{seqSel.codEstrutura}</span> / <span className="font-medium theme-text-primary">{seqSel.codRecurso}</span> será removido permanentemente.
              </p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3">
              <button onClick={() => setConfirmExcluir(false)} disabled={excluindo}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40">
                Cancelar
              </button>
              <button onClick={confirmarExcluirSeq} disabled={excluindo}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer bg-red-600 text-white disabled:opacity-40 disabled:cursor-not-allowed">
                {excluindo ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProtocoloPage() {
  return (
    <Suspense>
      <ProtocoloPageInner />
    </Suspense>
  )
}
