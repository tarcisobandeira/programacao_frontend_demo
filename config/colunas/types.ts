/**
 * Tipos e constantes compartilhadas pelas configurações de colunas (simples e full).
 */
import { Prog } from '@/types/Prog'

/** Rótulos de exibição para o campo tipoServico. */
export const TIPO_SERVICO_MAPA: Record<string, string> = {
  'Repetição_Alteração':     'Alteração',
  'Novo_Lay_Out':            'Novo Layout',
  'Amostra/Desenvolvimento': 'Amostra',
  'Corte_MP':                'Corte MP',
}

export type ColDef = {
  key: keyof Prog
  label: string
  tipo?: 'data' | 'numero'
  /** Casas decimais para `tipo: 'numero'` (padrão 2). Ex.: 0 = inteiro. */
  casas?: number
  /** Alinhamento da célula; sobrepõe o padrão (data→centro, número→direita). */
  align?: 'left' | 'center' | 'right'
  /** Campos extras exibidos na mesma célula, juntados ao valor de `key`. */
  merge?: (keyof Prog)[]
  /** Mapeia valores brutos para rótulos de exibição (ex.: 'Corte_MP' -> 'Corte MP'). */
  mapaValores?: Record<string, string>
}

export type ColGrupo = {
  grupo: string
  cor: string
  cols: ColDef[]
}
