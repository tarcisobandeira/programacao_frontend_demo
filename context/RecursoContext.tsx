'use client'
/**
 * Contexto global de navegação: recurso selecionado, vista, tema, fonte da tabela,
 * filtro de Nº Ordem e preferência de abertura de imagem.
 * Persiste tema, fonte e abrirImagemFora em localStorage.
 */
import { createContext, useContext, useEffect, useState } from 'react'

export type Vista = 'simples' | 'completa'
export type Tema = 'dark' | 'light'

// Níveis de fonte das tabelas (rem). Índice 0 = padrão.
export const FONTES_TABELA = ['0.75rem', '0.85rem', '0.95rem', '1.05rem']

export type ProgStats = {
  total: number
  loading: boolean
  error: string | null
}

type RecursoContextType = {
  selectedRecurso: string | null
  setSelectedRecurso: (r: string | null) => void
  vista: Vista
  setVista: (v: Vista) => void
  progStats: ProgStats
  setProgStats: (s: ProgStats) => void
  tema: Tema
  setTema: (t: Tema) => void
  fonteTabela: number
  setFonteTabela: (n: number) => void
  filtroNumOrdem: string
  setFiltroNumOrdem: (s: string) => void
  abrirImagemFora: boolean
  setAbrirImagemFora: (b: boolean) => void
}

const RecursoContext = createContext<RecursoContextType>({
  selectedRecurso: null,
  setSelectedRecurso: () => {},
  vista: 'simples',
  setVista: () => {},
  progStats: { total: 0, loading: false, error: null },
  setProgStats: () => {},
  tema: 'dark',
  setTema: () => {},
  fonteTabela: 0,
  setFonteTabela: () => {},
  filtroNumOrdem: '',
  setFiltroNumOrdem: () => {},
  abrirImagemFora: false,
  setAbrirImagemFora: () => {},
})

export function RecursoProvider({ children }: { children: React.ReactNode }) {
  const [selectedRecurso, setSelectedRecurso] = useState<string | null>(null)
  const [vista, setVista] = useState<Vista>('simples')
  const [tema, setTema] = useState<Tema>('light')
  const [fonteTabela, setFonteTabela] = useState(0)
  const [filtroNumOrdem, setFiltroNumOrdem] = useState('')
  const [abrirImagemFora, setAbrirImagemFora] = useState(false)
  const [progStats, setProgStats] = useState<ProgStats>({
    total: 0,
    loading: false,
    error: null,
  })

  // Carrega tema e tamanho de fonte salvos uma única vez, no mount.
  useEffect(() => {
    try {
      const salvo = localStorage.getItem('tema')
      if (salvo === 'dark' || salvo === 'light') setTema(salvo)

      const fonte = Number(localStorage.getItem('fonteTabela'))
      if (!Number.isNaN(fonte) && fonte >= 0 && fonte < FONTES_TABELA.length) setFonteTabela(fonte)

      if (localStorage.getItem('abrirImagemFora') === '1') setAbrirImagemFora(true)
    } catch { /* SecurityError — storage inacessível (modo privado) */ }
  }, [])

  // Apenas aplica a classe na <html> sempre que o tema muda — NÃO persiste aqui,
  // para não sobrescrever o valor salvo com o default durante o carregamento.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'dark')
  }, [tema])

  // Aplica o tamanho da fonte das tabelas via CSS variable.
  useEffect(() => {
    document.documentElement.style.setProperty('--fonte-tabela', FONTES_TABELA[fonteTabela])
  }, [fonteTabela])

  // Troca de tema disparada pelo usuário: atualiza o estado e persiste no cache.
  const mudarTema = (t: Tema) => {
    setTema(t)
    try { localStorage.setItem('tema', t) } catch { /* QuotaExceededError */ }
  }

  // Ajuste de fonte disparado pelo usuário: limita ao range e persiste.
  const mudarFonteTabela = (n: number) => {
    const nivel = Math.max(0, Math.min(FONTES_TABELA.length - 1, n))
    setFonteTabela(nivel)
    try { localStorage.setItem('fonteTabela', String(nivel)) } catch { /* QuotaExceededError */ }
  }

  // Preferência de abrir imagem em nova aba (fora) x visualizador (dentro).
  const mudarAbrirImagemFora = (b: boolean) => {
    setAbrirImagemFora(b)
    try { localStorage.setItem('abrirImagemFora', b ? '1' : '0') } catch { /* QuotaExceededError */ }
  }

  return (
    <RecursoContext.Provider
      value={{ selectedRecurso, setSelectedRecurso, vista, setVista, progStats, setProgStats, tema, setTema: mudarTema, fonteTabela, setFonteTabela: mudarFonteTabela, filtroNumOrdem, setFiltroNumOrdem, abrirImagemFora, setAbrirImagemFora: mudarAbrirImagemFora }}
    >
      {children}
    </RecursoContext.Provider>
  )
}

export function useRecurso() {
  return useContext(RecursoContext)
}
