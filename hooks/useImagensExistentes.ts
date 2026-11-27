'use client'
/**
 * Carrega, de uma vez, as chaves que possuem imagem para um tipo (PA/CM).
 * Aceita o formato antigo (lista de strings) e o novo (objetos com metadados).
 * `chaves` serve para destaque/bloqueio de botões; `meta` expõe auditoria.
 * `recarregar` incrementa um contador de versão para re-disparar o fetch.
 */
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'

export type ImagemMeta = {
  chave: string
  userInclusao?: string | null
  dataInclusao?: string | null
  userAlteracao?: string | null
  dataAlteracao?: string | null
}

type Item = string | ImagemMeta

export function useImagensExistentes(tipo: 'PA' | 'CM', enabled = true) {
  const [chaves, setChaves] = useState<Set<string>>(new Set())
  const [meta, setMeta] = useState<Map<string, ImagemMeta>>(new Map())
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    apiFetch(`/imagens/existentes/${tipo}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((lista: Item[]) => {
        const novasChaves = new Set<string>()
        const novoMeta = new Map<string, ImagemMeta>()
        for (const item of lista) {
          if (typeof item === 'string') {
            const c = item.trim()
            if (c) novasChaves.add(c)
          } else if (item && typeof item.chave === 'string') {
            const c = item.chave.trim()
            if (!c) continue
            novasChaves.add(c)
            novoMeta.set(c, { ...item, chave: c })
          }
        }
        setChaves(novasChaves)
        setMeta(novoMeta)
      })
      .catch(() => { /* ignora aborts/erros; assume "sem imagem" */ })

    return () => controller.abort()
  }, [tipo, enabled, versao])

  return { chaves, meta, recarregar: () => setVersao((v) => v + 1) }
}
