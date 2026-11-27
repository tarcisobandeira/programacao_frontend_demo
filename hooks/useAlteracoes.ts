'use client'
/**
 * Cruza o log de alterações (useLog) com a programação.
 * Exporta utilitários de formatação/classificação (fmtDataHora, direcao, isSentinela,
 * resumoAlteracao) e o hook useAlteracoes, que agrupa as entradas por numOrdem
 * e devolve um Map pronto para o indicador de seta e o modal de histórico.
 */
import { useMemo } from 'react'
import moment from 'moment'
import { useLog } from '@/hooks/useLog'
import { LogUpdate } from '@/types/LogUpdate'

moment.locale('pt-br')

export type AlteracaoOrdem = {
  ultima: LogUpdate
  historico: LogUpdate[] // ordenado do mais recente para o mais antigo
}

export type Direcao = 'antecipou' | 'adiou' | 'igual' | null

/** 01/01/2000 é um valor sentinela ("sem valor"). */
export function isSentinela(v?: string | null): boolean {
  if (!v) return false
  const m = moment(String(v), moment.ISO_8601, true)
  return m.isValid() && m.year() === 2000 && m.month() === 0 && m.date() === 1
}

/** Formata uma data ISO como DD/MM/YYYY HH:mm (ou só data quando 00:00). */
export function fmtDataHora(v?: string | null): string {
  if (!v) return ''
  const m = moment(String(v), moment.ISO_8601, true)
  if (!m.isValid()) return String(v)
  if (isSentinela(v)) return ''
  const temHora = m.hour() !== 0 || m.minute() !== 0
  return m.format(temHora ? 'DD/MM/YYYY HH:mm' : 'DD/MM/YYYY')
}

/** Compara valorAnterior x valorNovo: antecipou (mais cedo) ou adiou (mais tarde). */
export function direcao(log: LogUpdate): Direcao {
  const ant = moment(String(log.valorAnterior), moment.ISO_8601, true)
  const nov = moment(String(log.valorNovo), moment.ISO_8601, true)
  if (!ant.isValid() || !nov.isValid()) return null
  if (nov.isBefore(ant)) return 'antecipou'
  if (nov.isAfter(ant)) return 'adiou'
  return 'igual'
}

/**
 * Uma linha só conta como alteração se tiver um "valor anterior" real.
 * Inserts (criação na fila) chegam sem valorAnterior (null/vazio) ou com o
 * sentinela 01/01/2000 — esses são ignorados: a ordem só aparece no log
 * quando houver uma mudança de fato.
 */
export function ehAlteracao(log: LogUpdate): boolean {
  const ant = log.valorAnterior
  if (!ant) return false
  if (isSentinela(ant)) return false
  return true
}

/** Texto do tooltip com o resumo da última alteração. */
export function resumoAlteracao(log: LogUpdate): string {
  return `Última alteração: ${fmtDataHora(log.valorAnterior)} → ${fmtDataHora(log.valorNovo)} • ${moment(String(log.dataHora)).fromNow()}`
}

/**
 * Mapa numOrdem -> última alteração + histórico, considerando apenas o recurso
 * informado (ou todos, se null).
 */
export function useAlteracoes(recurso: string | null) {
  const { dados } = useLog(recurso)

  return useMemo(() => {
    const mapa = new Map<string, AlteracaoOrdem>()

    for (const log of dados) {
      if (recurso && log.recurso !== recurso) continue
      if (!ehAlteracao(log)) continue // ignora a criação; só mudanças reais

      const atual = mapa.get(log.numOrdem)
      if (!atual) {
        mapa.set(log.numOrdem, { ultima: log, historico: [log] })
      } else {
        atual.historico.push(log)
        if (String(log.dataHora).localeCompare(String(atual.ultima.dataHora)) > 0) {
          atual.ultima = log
        }
      }
    }

    for (const item of mapa.values()) {
      item.historico.sort((a, b) => String(b.dataHora).localeCompare(String(a.dataHora)))
    }

    return mapa
  }, [dados, recurso])
}
