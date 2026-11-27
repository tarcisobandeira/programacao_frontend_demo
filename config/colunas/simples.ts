/**
 * Configuração de colunas para a vista "Simples": subconjunto essencial para visualização compacta.
 */
import { ColGrupo, TIPO_SERVICO_MAPA } from './types'

export const colunasSimples: ColGrupo[] = [
  {
    grupo: 'Datas',
    cor: 'bg-violet-800',
    cols: [
      { key: 'dtIniPlan', label: 'Dt. Início',  tipo: 'data' },
      { key: 'dtEntrega', label: 'Dt. Entrega', tipo: 'data' },
    ],
  },
  {
    grupo: 'Ordem',
    cor: 'bg-blue-800',
    cols: [
      { key: 'numOrdem', label: 'OP' },
    ],
  },
  {
    grupo: 'Cliente / Produto',
    cor: 'bg-emerald-800',
    cols: [
      { key: 'nomeCliente', label: 'Cliente'   },
      { key: 'produto',     label: 'Descrição' },
    ],
  },
  {
    grupo: 'Serviço',
    cor: 'bg-cyan-800',
    cols: [
      { key: 'tipoServico', label: 'Tipo Serviço', mapaValores: TIPO_SERVICO_MAPA },
    ],
  },
  {
    grupo: 'Quantidades',
    cor: 'bg-orange-800',
    cols: [
      { key: 'qtdPlanejada', label: 'Qtd. Plan.', tipo: 'numero' },
      { key: 'qtdProduzida', label: 'Qtd. Prod.', tipo: 'numero' },
    ],
  },
  {
    grupo: 'Produção',
    cor: 'bg-rose-800',
    cols: [
      { key: 'codAtiv',      label: 'Atividade' },
      { key: 'descMaterialQuim', label: 'Mat. Quím.'},
      { key: 'codItem',      label: 'Cód. Item'    },
      { key: 'descMaterial', label: 'Material'     },
      { key: 'tipoProduto',  label: 'Tipo Produto' },
      { key: 'printColor',  label: 'Cor'       },
      { key: 'printHeight', label: 'Cilindro', tipo: 'numero', casas: 0, align: 'center' },
    ],
  },
  {
    grupo: 'Pendências',
    cor: 'bg-yellow-800',
    cols: [
      { key: 'pendImp', label: 'Pend. Imp.' },
    ],
  },
  {
    grupo: 'Controle',
    cor: 'bg-zinc-700',
    cols: [
      { key: 'proximaAtiv', label: 'Próx. Ativ.' },
      { key: 'pa',          label: 'PA'          },
      { key: 'padraoCor',   label: 'Padrão Cor', mapaValores: { S: 'Sim', N: 'Não' } },
      { key: 'docOk',       label: 'Doc OK'      },
    ],
  },
]
