'use client'
/**
 * Tabela de saldo de metros por recurso, agrupada por setor, para os próximos 6 meses.
 */
import { useMemo } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import moment from 'moment'
import { useProgMetro } from '@/hooks/useProgMetro'
import { useRecurso } from '@/context/RecursoContext'

moment.locale('pt-br')

const SECTOR_NAMES: Record<string, string> = {
  '01-IMP': 'Impressoras',
  '02-LAM': 'Laminadoras',
  '03-REB': 'Rebobinadeiras',
}

type Linha = {
  recurso: string
  setor: string
  codSetor: string
  valores: Record<string, number>
  total: number
}

type Grupo = {
  codSetor: string
  setor: string
  linhas: Linha[]
  subtotais: Record<string, number>
  total: number
}

const fmt = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function ProgMetroTable() {
  const { dados, loading, error } = useProgMetro()
  const router = useRouter()
  const pathname = usePathname()
  const { setSelectedRecurso } = useRecurso()

  // Mês atual + os próximos 5 meses.
  const meses = useMemo(() => {
    const base = moment().startOf('month')
    return Array.from({ length: 6 }, (_, i) => {
      const m = base.clone().add(i, 'month')
      return { key: m.format('YYYY-MM'), label: m.format('MMM/YY') }
    })
  }, [])

  // Agrupa o saldo por recurso e por mês.
  const linhas = useMemo(() => {
    const chavesMes = new Set(meses.map((m) => m.key))
    const mapa = new Map<string, Linha>()

    for (const row of dados) {
      const m = moment(String(row.DtIniPlan), moment.ISO_8601, true)
      if (!m.isValid()) continue
      const chaveMes = m.format('YYYY-MM')
      if (!chavesMes.has(chaveMes)) continue // fora da janela de 6 meses

      let linha = mapa.get(row.CodRecurso)
      if (!linha) {
        linha = {
          recurso: row.CodRecurso,
          setor: SECTOR_NAMES[row.CodSetor] ?? row.CodSetor,
          codSetor: row.CodSetor,
          valores: {},
          total: 0,
        }
        mapa.set(row.CodRecurso, linha)
      }

      const val = Number(row.QTD_SALDO) || 0
      linha.valores[chaveMes] = (linha.valores[chaveMes] ?? 0) + val
      linha.total += val
    }

    return Array.from(mapa.values()).sort(
      (a, b) =>
        a.codSetor.localeCompare(b.codSetor) || a.recurso.localeCompare(b.recurso),
    )
  }, [dados, meses])

  // Agrupa as linhas por setor, com subtotais por mês e total do setor.
  const grupos = useMemo(() => {
    const mapa = new Map<string, Grupo>()
    for (const linha of linhas) {
      let g = mapa.get(linha.codSetor)
      if (!g) {
        g = { codSetor: linha.codSetor, setor: linha.setor, linhas: [], subtotais: {}, total: 0 }
        mapa.set(linha.codSetor, g)
      }
      g.linhas.push(linha)
      for (const m of meses) {
        const v = linha.valores[m.key]
        if (v != null) g.subtotais[m.key] = (g.subtotais[m.key] ?? 0) + v
      }
      g.total += linha.total
    }
    return Array.from(mapa.values()).sort((a, b) => a.codSetor.localeCompare(b.codSetor))
  }, [linhas, meses])

  // Total geral (soma de todos os recursos).
  const totalGeral = useMemo(
    () => linhas.reduce((acc, l) => acc + l.total, 0),
    [linhas],
  )

  // Células de meses (valor por mês); traço opcional quando vazio.
  // No celular mostra só os 3 primeiros meses (visual); o Total continua
  // somando os 6 — ver `linha.total` / subtotais / total geral.
  const celulasMeses = (valores: Record<string, number>, mostrarTraco = true) =>
    meses.map((m, i) => {
      const val = valores[m.key]
      return (
        <td
          key={m.key}
          className={`px-3 py-2 border whitespace-nowrap text-right font-mono theme-border-table ${i >= 3 ? 'hidden md:table-cell' : ''}`}
        >
          {val != null ? fmt(val) : (mostrarTraco ? <span className="theme-text-muted">—</span> : '')}
        </td>
      )
    })

  return (
    <div className="flex flex-col flex-1 min-h-0">

      <div className="flex items-center gap-3 px-4 py-2 border-b theme-filter-bar">
        <span className="text-xs font-semibold uppercase tracking-widest theme-text-secondary">
          Visão Geral
        </span>
        {!loading && !error && (
          <span className="text-xs theme-text-muted">{linhas.length} recurso(s)</span>
        )}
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

      {!loading && !error && linhas.length === 0 && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Nenhum registro encontrado nos próximos 6 meses.
        </div>
      )}

      {/* Blocos por setor, com total geral no topo */}
      {!loading && linhas.length > 0 && (
        <div className="flex-1 overflow-auto min-h-0 p-3 space-y-4">
          <div className="theme-setor-band flex items-center justify-between px-3 py-2 rounded border theme-border-table">
            <span className="text-sm uppercase tracking-wide">Total geral</span>
            <span className="text-sm font-mono">{fmt(totalGeral)}</span>
          </div>

          {grupos.map((grupo) => (
            <div key={grupo.codSetor} className="rounded border overflow-hidden theme-border-table">
              <div className="theme-setor-band px-3 py-2">
                <span className="text-sm uppercase tracking-wide">{grupo.setor}</span>
              </div>

              <table className="tabela-fonte w-max min-w-full theme-table">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-center border whitespace-nowrap theme-thead">#</th>
                    <th className="px-3 py-1.5 text-center border font-medium whitespace-nowrap theme-thead">Recurso</th>
                    {meses.map((m, i) => (
                      <th
                        key={m.key}
                        className={`px-3 py-1.5 text-center border font-medium whitespace-nowrap uppercase theme-thead ${i >= 3 ? 'hidden md:table-cell' : ''}`}
                      >
                        {m.label}
                      </th>
                    ))}
                    <th className="px-3 py-1.5 text-center border font-semibold whitespace-nowrap theme-thead">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {grupo.linhas.map((linha, idx) => (
                    <tr
                      key={linha.recurso}
                      onClick={() => {
                        setSelectedRecurso(linha.recurso.toUpperCase())
                        router.replace(pathname + '?r=' + encodeURIComponent(linha.recurso.toLowerCase()))
                      }}
                      className={`cursor-pointer ${idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}`}
                    >
                      <td className="px-4 py-2 text-center border font-mono theme-cell-index">{idx + 1}</td>
                      <td className="px-3 py-2 border whitespace-nowrap theme-border-table">{linha.recurso}</td>
                      {celulasMeses(linha.valores)}
                      <td className="px-3 py-2 border whitespace-nowrap text-right font-mono font-semibold theme-border-table">
                        {fmt(linha.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="theme-subtotal">
                    <td className="px-4 py-2 border theme-border-table" />
                    <td className="px-3 py-2 border whitespace-nowrap uppercase theme-border-table">Subtotal</td>
                    {celulasMeses(grupo.subtotais, false)}
                    <td className="px-3 py-2 border whitespace-nowrap text-right font-mono theme-border-table">
                      {fmt(grupo.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
