'use client'
/**
 * Página de detalhe e edição de protocolo: exibe modelos/linhas, permite edição
 * em modo formulário com reordenação por drag-and-drop e seleção de modelos.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCodRecurso } from '@/hooks/useCodRecurso'
import { useModelos } from '@/hooks/useModelos'
import { voltarProtocolo } from '@/lib/voltarProtocolo'
import { Protocolo } from '@/types/Protocolo'
import { Modelo } from '@/types/Modelo'
import { ProtocoloEstrutura } from '@/types/ProtocoloEstrutura'
import { CodAtiv } from '@/types/CodAtiv'
import ModeloModal from '@/components/ModeloModal'
import SelectBusca from '@/components/SelectBusca'
import { localISOString } from '@/lib/formatarData'

const XIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)
const UpIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15" />
  </svg>
)
const DownIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)
const GripIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
    <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
    <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
  </svg>
)
const CheckIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

type Modo = 'ver' | 'editar'
type TipoColuna = 'texto' | 'numero'
interface ColunaDef { id?: string; nome: string; tipo: TipoColuna }
interface LinhaDados { label: string; valores: string[]; padrao?: boolean; obrigatorio?: boolean }
interface ModeloProtocolo {
  modeloId: number
  nome: string
  colunas: ColunaDef[]
  linhas: LinhaDados[]
}
interface LinhaTemplate { label: string; codRecurso?: string; codRecursos?: string[]; obrigatorio?: boolean }
interface CorpoModeloTemplate { colunas: ColunaDef[]; linhas: LinhaTemplate[] }

function parseCorpoModelo(corpo: string | null): CorpoModeloTemplate {
  if (!corpo) return { colunas: [], linhas: [] }
  try {
    const parsed = JSON.parse(corpo)
    const colunas: ColunaDef[] = (parsed.colunas ?? []).map((c: any, ci: number) =>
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

function filtrarLinhasPorRecurso(linhas: LinhaTemplate[], codRecurso: string): LinhaTemplate[] {
  return linhas.filter((l) => {
    if (l.codRecursos?.length) return l.codRecursos.includes(codRecurso)
    return !l.codRecurso || l.codRecurso === codRecurso
  })
}

function parseCorpoProtocolo(corpo: string | null, modelos: Modelo[], codRecurso?: string): ModeloProtocolo[] {
  if (!corpo) return []
  let parsed: { grupos: any[] }
  try { parsed = JSON.parse(corpo) } catch { return [] }

  return (parsed.grupos ?? []).flatMap((g: any): ModeloProtocolo[] => {
    const model = modelos.find((m) => m.id === g.grupoId)

    // Formato antigo: tem campo 'colunas' ou modelos ainda não carregaram
    const isOld = g.colunas !== undefined || (g.linhas?.[0]?.valores && Array.isArray(g.linhas[0]?.valores))
    if (isOld) {
      if (!model) {
        return [{ modeloId: g.grupoId, nome: g.nome ?? '—', colunas: g.colunas ?? [], linhas: g.linhas ?? [] }]
      }
      const { colunas: modelCols } = parseCorpoModelo(model.corpo)
      const valorCols = modelCols.slice(1)
      return [{
        modeloId: g.grupoId,
        nome: model.nome ?? '',
        colunas: modelCols,
        linhas: (g.linhas ?? []).map((ln: any) => ({
          label: ln.label ?? '',
          padrao: ln.padrao,
          valores: valorCols.map((_col, vi) => ln.valores?.[vi] ?? ''),
        })),
      }]
    }

    // Formato novo: valores é { [colId]: string }
    if (!model) return []
    const { colunas: modelCols, linhas: modelLinhas } = parseCorpoModelo(model.corpo)
    const valorCols = modelCols.slice(1)
    const padraoStored: any[] = (g.linhas ?? []).filter((l: any) => l.padrao)
    const userLines: any[] = (g.linhas ?? []).filter((l: any) => !l.padrao)

    // Aplica o mesmo filtro de codRecurso usado na criação
    const linhasFiltradas = codRecurso ? filtrarLinhasPorRecurso(modelLinhas, codRecurso) : modelLinhas

    return [{
      modeloId: g.grupoId,
      nome: model.nome ?? '',
      colunas: modelCols,
      linhas: [
        ...linhasFiltradas.map((ml, idx) => ({
          label: ml.label ?? '',
          padrao: true as const,
          valores: valorCols.map((col) => padraoStored[idx]?.valores?.[col.id ?? `idx-${valorCols.indexOf(col)}`] ?? ''),
          ...(ml.obrigatorio ? { obrigatorio: true } : {}),
        })),
        ...userLines.map((ul: any) => ({
          label: ul.label ?? '',
          valores: valorCols.map((col) => ul.valores?.[col.id ?? `idx-${valorCols.indexOf(col)}`] ?? ''),
        })),
      ],
    }]
  })
}

function modeloParaProtocolo(m: Modelo, codRecursoSelecionado: string): ModeloProtocolo {
  const { colunas, linhas } = parseCorpoModelo(m.corpo)
  const nValores = Math.max(0, colunas.length - 1)
  return {
    modeloId: m.id,
    nome: m.nome ?? '',
    colunas,
    linhas: linhas
      .filter((l) => {
        if (l.codRecursos?.length) return l.codRecursos.includes(codRecursoSelecionado)
        return !l.codRecurso || l.codRecurso === codRecursoSelecionado
      })
      .map((l) => ({ label: l.label, valores: Array(nValores).fill(''), padrao: true, ...(l.obrigatorio ? { obrigatorio: true } : {}) })),
  }
}

export default function ProtocoloDetalhe() {
  const { usuario, logado } = useAuth()
  const router = useRouter()
  const params = useParams()
  const id = Number(params.id)

  const { dados: recursos, loading: loadRecursos } = useCodRecurso()
  const { dados: modelosCatalog, loading: loadModelos, recarregar: recarregarModelos } = useModelos()

  const [montado, setMontado] = useState(false)
  const [modo, setModo] = useState<Modo>('ver')
  const [protocolo, setProtocolo] = useState<Protocolo | null>(null)
  const [loadProtocolo, setLoadProtocolo] = useState(true)
  const [erroProtocolo, setErroProtocolo] = useState<string | null>(null)

  const [nome, setNome] = useState('')
  const [codRecurso, setCodRecurso] = useState('')
  const [codAtiv, setCodAtiv] = useState<string | null>(null)
  const [codAtivLista, setCodAtivLista] = useState<CodAtiv[]>([])
  const [modelos, setModelos] = useState<ModeloProtocolo[]>([])
  const [modalModelos, setModalModelos] = useState(false)
  const [buscaModalModelos, setBuscaModalModelos] = useState('')
  const [modalCriarModelo, setModalCriarModelo] = useState(false)
  const [modelosSelecionados, setModelosSelecionados] = useState<number[]>([])
  const [arrastandoIdx, setArrastandoIdx] = useState<number | null>(null)
  const [arrastandoSobre, setArrastandoSobre] = useState<number | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // ligações (somente leitura — edição via tela de Ligação)
  const [peVinculos, setPeVinculos] = useState<ProtocoloEstrutura[]>([])

  // Refs dos inputs de label de cada grupo, para focar o último após adicionar linha.
  const labelRefs = useRef<Record<number, HTMLInputElement[]>>({})
  const setLabelRef = (gi: number, li: number) => (el: HTMLInputElement | null) => {
    if (!labelRefs.current[gi]) labelRefs.current[gi] = []
    if (el) labelRefs.current[gi][li] = el
  }

  useEffect(() => setMontado(true), [])

  useEffect(() => {
    apiFetch(`/codAtiv/all`)
      .then((r) => r.ok ? r.json() as Promise<CodAtiv[]> : Promise.resolve([]))
      .then((data) => setCodAtivLista(data))
      .catch(() => setCodAtivLista([]))
  }, [])

  useEffect(() => {
    if (!id) return
    setLoadProtocolo(true)
    Promise.all([
      apiFetch(`/protocolo/${id}`)
        .then((r) => { if (!r.ok) throw new Error('Protocolo não encontrado'); return r.json() as Promise<Protocolo> }),
      apiFetch(`/pe/all`)
        .then((r) => r.ok ? (r.json() as Promise<ProtocoloEstrutura[]>) : Promise.resolve([] as ProtocoloEstrutura[]))
        .catch(() => [] as ProtocoloEstrutura[]),
    ])
      .then(([protocoloData, peData]) => {
        setProtocolo(protocoloData)
        setNome(protocoloData.nome ?? '')
        setCodRecurso(protocoloData.codRecurso ?? '')
        setCodAtiv(protocoloData.codAtiv ?? null)
        setModelos(parseCorpoProtocolo(protocoloData.corpo, modelosCatalog, protocoloData.codRecurso ?? ''))
        setPeVinculos(peData.filter((pe) => pe.protocolo.id === id))
        const editKey = sessionStorage.getItem('protocolo-editar')
        if (editKey === String(id)) {
          sessionStorage.removeItem('protocolo-editar')
          setModo('editar')
        }
      })
      .catch((e: Error) => setErroProtocolo(e.message))
      .finally(() => setLoadProtocolo(false))
  }, [id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && modalModelos) setModalModelos(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalModelos])

  const podeAcessar = usuario?.perfil === 'PROTOCOLOS' || usuario?.perfil === 'ADMIN'

  useEffect(() => {
    if (montado && (!logado || !podeAcessar)) {
      router.replace('/')
    }
  }, [montado, logado, podeAcessar, router])

  const modelosExibidos = useMemo(() => {
    if (!protocolo) return []
    return modo === 'ver'
      ? parseCorpoProtocolo(protocolo.corpo, modelosCatalog, protocolo.codRecurso ?? '')
      : modelos
  }, [modo, protocolo, modelosCatalog, modelos])

  if (!montado) return null
  if (!logado || !podeAcessar) return null

  const sincronizarComProtocolo = () => {
    if (protocolo) {
      setNome(protocolo.nome ?? '')
      setCodRecurso(protocolo.codRecurso ?? '')
      setCodAtiv(protocolo.codAtiv ?? null)
      setModelos(parseCorpoProtocolo(protocolo.corpo, modelosCatalog, protocolo.codRecurso ?? ''))
    }
    setErro(null)
  }

  const entrarEditar = () => { sincronizarComProtocolo(); setModo('editar') }
  const cancelarEditar = () => { sincronizarComProtocolo(); setModo('ver') }

  const toggleModeloSelecionado = (id: number) =>
    setModelosSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  const confirmarModelos = () => {
    const novos = modelosCatalog.filter(
      (m) => modelosSelecionados.includes(m.id) && !modelos.some((mod) => mod.modeloId === m.id)
    )
    setModelos((prev) => [...prev, ...novos.map((m) => modeloParaProtocolo(m, codRecurso))])
    setModalModelos(false)
    setModelosSelecionados([])
  }

  const fecharModalModelos = () => { setModalModelos(false); setModelosSelecionados([]); setBuscaModalModelos('') }

  const removeModelo = (gi: number) =>
    setModelos((prev) => prev.filter((_, i) => i !== gi))

  const moveModelo = (gi: number, dir: -1 | 1) => {
    const next = gi + dir
    if (next < 0 || next >= modelos.length) return
    setModelos((prev) => { const a = [...prev]; [a[gi], a[next]] = [a[next], a[gi]]; return a })
  }

  const soltarModelo = (alvoIdx: number) => {
    setArrastandoSobre(null)
    if (arrastandoIdx === null || arrastandoIdx === alvoIdx) return
    setModelos((prev) => {
      const a = [...prev]
      const [item] = a.splice(arrastandoIdx, 1)
      a.splice(alvoIdx, 0, item)
      return a
    })
    setArrastandoIdx(null)
  }

  const addLinha = (gi: number) =>
    setModelos((prev) => prev.map((mod, i) => i !== gi ? mod : {
      ...mod,
      linhas: [...mod.linhas, { label: '', valores: Array(Math.max(0, mod.colunas.length - 1)).fill('') }],
    }))

  const addLinhaEFocar = (gi: number) => {
    addLinha(gi)
    setTimeout(() => {
      const refs = labelRefs.current[gi] ?? []
      refs[refs.length - 1]?.focus()
    }, 0)
  }

  const removeLinha = (gi: number, li: number) =>
    setModelos((prev) => prev.map((mod, i) => i !== gi ? mod : {
      ...mod, linhas: mod.linhas.filter((_, j) => j !== li),
    }))

  const setLabelLinha = (gi: number, li: number, val: string) =>
    setModelos((prev) => prev.map((mod, i) => i !== gi ? mod : {
      ...mod, linhas: mod.linhas.map((ln, j) => j !== li ? ln : { ...ln, label: val }),
    }))

  const setValor = (gi: number, li: number, vi: number, val: string) =>
    setModelos((prev) => prev.map((mod, i) => i !== gi ? mod : {
      ...mod,
      linhas: mod.linhas.map((ln, j) => j !== li ? ln : {
        ...ln, valores: ln.valores.map((v, k) => k !== vi ? v : val),
      }),
    }))

  const podeSalvar = !!nome.trim() && !!codRecurso && modelos.length > 0

  const submit = async () => {
    if (!protocolo) return
    setErro(null)
    setCarregando(true)
    try {
      const corpo = {
        grupos: modelos.map((mod) => ({
          grupoId: mod.modeloId,
          linhas: mod.linhas
            .filter((ln) => ln.label.trim() || ln.valores.some((v) => v.trim()))
            .map((ln) => ({
              ...(ln.padrao ? { padrao: true } : { label: ln.label }),
              valores: Object.fromEntries(
                mod.colunas.slice(1).map((col, vi) => [col.id ?? `idx-${vi}`, ln.valores[vi] ?? ''])
              ),
            })),
        })),
      }
      const res = await apiFetch(`/protocolo/update/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          nome: nome.trim(),
          codRecurso,
          codAtiv: codAtiv ?? null,
          corpo: JSON.stringify(corpo),
          alteradoPor: usuario?.login,
          alteradoEm: localISOString(),
        }),
      })
      if (!res.ok) throw new Error()
      const updated: Protocolo = await res.json()
      setProtocolo(updated)
      setModelos(parseCorpoProtocolo(updated.corpo, modelosCatalog, updated.codRecurso ?? ''))
      setModo('ver')
    } catch {
      setErro('Não foi possível salvar. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  if (loadProtocolo) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
        Carregando...
      </div>
    )
  }
  if (erroProtocolo || !protocolo) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3">
        <p className="text-sm text-red-500">{erroProtocolo ?? 'Protocolo não encontrado.'}</p>
        <button onClick={() => router.push(voltarProtocolo())}
          className="text-xs px-3 py-1.5 rounded cursor-pointer theme-toggle theme-text-secondary">
          ← Voltar
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">

      {/* Barra de ações */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b theme-filter-bar">
        <button
          onClick={() => router.push(voltarProtocolo())}
          className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary"
        >
          ← Voltar
        </button>

        <div className="w-px h-5 theme-border-table border-l mx-1" />

        {modo === 'ver' ? (
          <>
            <button
              onClick={entrarEditar}
              className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
            >
              Editar
            </button>
            <div className="w-px h-5 theme-border-table border-l mx-1" />
            <span className="text-xs theme-text-secondary">Nome</span>
            <span className="text-xs font-medium theme-text-primary">{protocolo.nome ?? '—'}</span>
            <div className="w-px h-5 theme-border-table border-l mx-1" />
            <span className="text-xs theme-text-secondary">Máquina</span>
            <span className="text-xs font-medium theme-text-primary">{protocolo.codRecurso ?? '—'}</span>
            {protocolo.codAtiv && (
              <>
                <div className="w-px h-5 theme-border-table border-l mx-1" />
                <span className="text-xs theme-text-secondary">Atividade</span>
                <span className="text-xs font-medium theme-text-primary">{protocolo.codAtiv}</span>
              </>
            )}
            {peVinculos.length > 0 && (
              <>
                <div className="w-px h-5 theme-border-table border-l mx-1" />
                <span className="text-xs theme-text-secondary">Cód. Estrutura</span>
                <span className="text-xs font-mono theme-text-primary">
                  {peVinculos.map((pe) => pe.estrutura.codEstrutura).join(', ')}
                </span>
              </>
            )}
          </>
        ) : (
          <>
            <button
              onClick={submit}
              disabled={carregando || !podeSalvar}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${podeSalvar ? 'bg-green-600 text-white' : 'theme-toggle-btn-active'}`}
            >
              {carregando ? 'Salvando...' : 'Salvar'}
            </button>
            <button
              onClick={cancelarEditar}
              className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary"
            >
              Cancelar
            </button>
            <div className="w-px h-5 theme-border-table border-l mx-1" />
            <label className="flex items-center gap-2">
              <span className="text-xs theme-text-secondary whitespace-nowrap">Nome</span>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={100}
                placeholder="Nome do protocolo..."
                className="text-xs px-2 py-1.5 rounded theme-filter-input w-48"
              />
            </label>
            <div className="w-px h-5 theme-border-table border-l mx-1" />
            <div className="flex items-center gap-2">
              <span className="text-xs theme-text-secondary whitespace-nowrap">Máquina</span>
              <span className="text-xs font-medium theme-text-primary">{codRecurso || '—'}</span>
            </div>
            <div className="w-px h-5 theme-border-table border-l mx-1" />
            <label className="flex items-center gap-2">
              <span className="text-xs theme-text-secondary whitespace-nowrap">Atividade</span>
              <SelectBusca
                opcoes={codAtivLista.map((c) => ({ id: c.id, label: c.codAtiv }))}
                valor={codAtiv}
                onChange={setCodAtiv}
              />
            </label>
            <div className="ml-auto">
              <button
                onClick={() => setModalCriarModelo(true)}
                disabled={loadModelos}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                + Modelo
              </button>
            </div>
          </>
        )}
      </div>

      {erro && <div className="px-4 py-2 text-xs text-red-500">{erro}</div>}

      {/* Conteúdo */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="w-7/10 mx-auto space-y-6">

          {modelosExibidos.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <p className="text-sm theme-text-muted">Nenhum modelo neste protocolo.</p>
              {modo === 'editar' && (
                <button
                  onClick={() => setModalModelos(true)}
                  className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
                >
                  + Adicionar modelo
                </button>
              )}
            </div>
          )}

          {modelosExibidos.map((mod, gi) => {
            const valorCols = mod.colunas.slice(1)
            const temPadrao = mod.linhas.some((ln) => ln.padrao)
            const eAlvo = arrastandoSobre === gi && arrastandoIdx !== null && arrastandoIdx !== gi
            const indicadorCima = eAlvo && arrastandoIdx! > gi
            const indicadorBaixo = eAlvo && arrastandoIdx! < gi
            return (
              <div
                key={mod.modeloId}
                className="relative"
                onDragOver={(e) => { e.preventDefault(); setArrastandoSobre(gi) }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setArrastandoSobre(null) }}
                onDrop={() => soltarModelo(gi)}
              >
                {indicadorCima && <div style={{ position: 'absolute', top: -2, left: 0, right: 0, height: 2, background: '#60a5fa', zIndex: 10, borderRadius: 2 }} />}
                {indicadorBaixo && <div style={{ position: 'absolute', bottom: -2, left: 0, right: 0, height: 2, background: '#60a5fa', zIndex: 10, borderRadius: 2 }} />}
                <div
                className={`rounded-lg border theme-border-table overflow-hidden transition-opacity ${arrastandoIdx === gi ? 'opacity-40' : 'opacity-100'}`}
              >

                <div
                  className="flex items-center justify-between px-3 py-2 border-b theme-border-table theme-thead"
                  draggable={modo === 'editar'}
                  onDragStart={() => setArrastandoIdx(gi)}
                  onDragEnd={() => setArrastandoIdx(null)}
                  style={modo === 'editar' ? { cursor: 'grab' } : undefined}
                >
                  <div className="flex items-center gap-2">
                    {modo === 'editar' && (
                      <span className="theme-text-muted select-none"><GripIcon /></span>
                    )}
                    <span className="text-sm font-semibold theme-text-primary">{mod.nome}</span>
                  </div>
                  {modo === 'editar' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveModelo(gi, -1)}
                        disabled={gi === 0}
                        className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30 disabled:cursor-default"
                      >
                        <UpIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveModelo(gi, 1)}
                        disabled={gi === modelosExibidos.length - 1}
                        className="p-0.5 rounded cursor-pointer theme-text-muted theme-header-btn disabled:opacity-30 disabled:cursor-default"
                      >
                        <DownIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeModelo(gi)}
                        className="text-xs px-2 py-1 rounded cursor-pointer text-red-400 theme-header-btn ml-1"
                      >
                        Remover
                      </button>
                    </div>
                  )}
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
                        {modo === 'editar' && <th className="px-2 py-2 border theme-thead theme-border-table w-8" />}
                      </tr>
                    </thead>
                    <tbody>
                      {mod.linhas.map((ln, li) => (
                        <tr key={li} className={li % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                          <td className="px-3 py-2 border theme-border-table">
                            {modo === 'ver' ? (
                              <span className="text-xs theme-text-primary">{ln.label || '—'}</span>
                            ) : (
                              <input
                                ref={setLabelRef(gi, li)}
                                type="text"
                                value={ln.label}
                                onChange={ln.padrao ? undefined : (e) => setLabelLinha(gi, li, e.target.value)}
                                readOnly={ln.padrao}
                                placeholder="Label..."
                                className={`w-full min-w-28 text-xs px-2 py-1 rounded ${ln.padrao ? 'theme-text-muted cursor-default' : 'theme-filter-input'}`}
                              />
                            )}
                          </td>
                          {valorCols.map((col, vi) => (
                            <td key={vi} className={`px-3 py-2 border theme-border-table ${col.tipo === 'numero' ? 'text-right' : ''}`}>
                              {modo === 'ver' ? (
                                <span className="text-xs theme-text-primary">{ln.valores[vi] ?? '—'}</span>
                              ) : (
                                <input
                                  type={col.tipo === 'numero' ? 'number' : 'text'}
                                  value={ln.valores[vi] ?? ''}
                                  onChange={(e) => setValor(gi, li, vi, e.target.value)}
                                  className={`w-full min-w-20 text-xs px-2 py-1 rounded theme-filter-input ${col.tipo === 'numero' ? 'text-right' : ''} ${ln.obrigatorio && !(ln.valores[vi] ?? '').trim() ? 'ring-1 ring-red-400' : ''}`}
                                  onKeyDown={vi === valorCols.length - 1 && li === mod.linhas.length - 1 && !temPadrao
                                    ? (e) => { if (e.key === 'Tab') { e.preventDefault(); addLinhaEFocar(gi) } }
                                    : undefined}
                                />
                              )}
                            </td>
                          ))}
                          {modo === 'editar' && (
                            <td className="px-1 py-1 border theme-border-table text-center w-8">
                              {!ln.padrao && (
                                <button
                                  type="button"
                                  onClick={() => removeLinha(gi, li)}
                                  className="p-0.5 rounded cursor-pointer text-red-400 theme-header-btn"
                                >
                                  <XIcon />
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                      {mod.linhas.length === 0 && (
                        <tr>
                          <td
                            colSpan={mod.colunas.length + (modo === 'editar' ? 1 : 0)}
                            className="px-3 py-4 text-center text-xs theme-text-muted border theme-border-table"
                          >
                            Nenhuma linha.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {modo === 'editar' && !temPadrao && (
                  <div className="px-3 py-2 border-t theme-border-table">
                    <button
                      type="button"
                      onClick={() => addLinha(gi)}
                      className="text-xs px-2 py-1 rounded cursor-pointer theme-toggle theme-text-secondary"
                    >
                      + Linha
                    </button>
                  </div>
                )}
              </div>
              </div>
            )
          })}

          {modo === 'editar' && modelosExibidos.length > 0 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setModalModelos(true)}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
              >
                + Adicionar modelo
              </button>
            </div>
          )}
        </div>
      </div>

      {modalCriarModelo && (
        <ModeloModal
          modelo={null}
          onClose={() => setModalCriarModelo(false)}
          onSalvo={() => { recarregarModelos(); setModalCriarModelo(false) }}
        />
      )}

      {modalModelos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 theme-modal-overlay">
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-lg shadow-xl theme-modal overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table shrink-0">
              <span className="text-sm font-semibold theme-text-primary">Selecionar modelos</span>
              <button
                onClick={fecharModalModelos}
                className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
              >
                <XIcon />
              </button>
            </div>
            <div className="px-3 py-2 border-b theme-border-table shrink-0">
              <input
                autoFocus
                type="text"
                value={buscaModalModelos}
                onChange={(e) => setBuscaModalModelos(e.target.value)}
                placeholder="Buscar modelo..."
                className="w-full text-xs px-2 py-1.5 rounded theme-filter-input"
              />
            </div>
            <div className="max-h-72 overflow-y-auto">
              {modelosCatalog.length === 0 && (
                <p className="text-xs theme-text-muted px-4 py-6 text-center">Nenhum modelo cadastrado.</p>
              )}
              {modelosCatalog.filter((m) => !buscaModalModelos.trim() || (m.nome ?? '').toLowerCase().includes(buscaModalModelos.toLowerCase())).map((m) => {
                const jaAdicionado = modelos.some((mod) => mod.modeloId === m.id)
                const selecionado = modelosSelecionados.includes(m.id)
                return (
                  <button
                    key={m.id}
                    onClick={() => !jaAdicionado && toggleModeloSelecionado(m.id)}
                    disabled={jaAdicionado}
                    className={`w-full text-left px-4 py-3 text-sm border-b theme-border-table flex items-center gap-3 transition-colors ${
                      jaAdicionado
                        ? 'theme-text-muted cursor-not-allowed opacity-50'
                        : 'theme-text-primary cursor-pointer theme-toggle'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${selecionado ? 'theme-toggle-btn-active' : 'theme-border-table border'}`}>
                      {selecionado && <CheckIcon />}
                    </span>
                    <span className="font-medium flex-1">{m.nome ?? '—'}</span>
                    {jaAdicionado && <span className="text-xs theme-text-muted">(já adicionado)</span>}
                  </button>
                )
              })}
            </div>
            <div className="px-4 py-3 border-t theme-border-table shrink-0 flex justify-end gap-2">
              <button
                onClick={fecharModalModelos}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle theme-text-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarModelos}
                disabled={modelosSelecionados.length === 0}
                className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {modelosSelecionados.length > 0 ? `Adicionar ${modelosSelecionados.length} modelo${modelosSelecionados.length > 1 ? 's' : ''}` : 'Adicionar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
