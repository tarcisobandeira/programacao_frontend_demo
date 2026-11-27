/**
 * Configuração de colunas para a vista "Completa": todos os campos disponíveis agrupados por categoria.
 */
import { ColGrupo, TIPO_SERVICO_MAPA } from './types'

export const colunasFull: ColGrupo[] = [
  {
    grupo: 'Identificação',
    cor: 'bg-blue-800',
    cols: [
      { key: 'numOrdem',     label: 'Num. Ordem' },
      { key: 'codAtiv',      label: 'Atividade'  },
      { key: 'codEstrutura', label: 'Estrutura'  },
    ],
  },
  {
    grupo: 'Cliente / Produto',
    cor: 'bg-emerald-800',
    cols: [
      { key: 'nomeCliente',      label: 'Cliente'      },
      { key: 'produto',          label: 'Produto'      },
      { key: 'pa',               label: 'PA'           },
      { key: 'descMaterial',     label: 'Material'     },
      { key: 'descMaterialQuim', label: 'Mat. Quím.'   },
      { key: 'tipoProduto',      label: 'Tipo Produto' },
      { key: 'imagempa',         label: 'Imagem PA'    },
    ],
  },
  {
    grupo: 'Datas',
    cor: 'bg-violet-800',
    cols: [
      { key: 'dtIniPlan', label: 'Dt. Início',  tipo: 'data' },
      { key: 'dtFimPlan', label: 'Dt. Fim',     tipo: 'data' },
      { key: 'dtEntrega', label: 'Dt. Entrega', tipo: 'data' },
    ],
  },
  {
    grupo: 'Quantidades',
    cor: 'bg-orange-800',
    cols: [
      { key: 'qtdPlanejada', label: 'Qtd. Plan.', tipo: 'numero' },
      { key: 'qtdProduzida', label: 'Qtd. Prod.', tipo: 'numero' },
      { key: 'qtdTotalKg',   label: 'Total Kg',   tipo: 'numero' },
      { key: 'unidade',      label: 'Unidade'    },
    ],
  },
  {
    grupo: 'Serviço / Impressão',
    cor: 'bg-cyan-800',
    cols: [
      { key: 'serviceFormat', label: 'Formato'      },
      { key: 'tipoServico', label: 'Tipo Serviço', mapaValores: TIPO_SERVICO_MAPA },
      { key: 'printColor',    label: 'Cor Imp.'     },
      { key: 'printHeight',   label: 'Alt. Imp.', tipo: 'numero', casas: 0, align: 'center' },
    ],
  },
  {
    grupo: 'Velocidades',
    cor: 'bg-rose-800',
    cols: [
      { key: 'velimp',  label: 'Vel. Imp.', tipo: 'numero' },
      { key: 'vellam',  label: 'Vel. Lam.', tipo: 'numero' },
      { key: 'velreb1', label: 'Vel. Reb.', tipo: 'numero' },
    ],
  },
  {
    grupo: 'Pendências',
    cor: 'bg-yellow-800',
    cols: [
      { key: 'pendImp',  label: 'Pend. Imp.'  },
      { key: 'pendLam1', label: 'Pend. Lam1'  },
      { key: 'pendLam2', label: 'Pend. Lam2'  },
      { key: 'pendLam3', label: 'Pend. Lam3'  },
    ],
  },
  {
    grupo: 'Controle',
    cor: 'bg-zinc-700',
    cols: [
      { key: 'proximaAtiv', label: 'Próx. Ativ.' },
      { key: 'desvios',     label: 'Desvios'     },
      { key: 'docOk',       label: 'Doc OK'      },
      { key: 'drawback',    label: 'Drawback'    },
      { key: 'numReq',      label: 'Num. Req.'   },
    ],
  },
]
