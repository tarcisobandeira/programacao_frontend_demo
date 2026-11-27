/**
 * Gera os JSONs fictícios do modo demo em lib/mock/data.
 *
 *   npm run mock:gerar
 *
 * - Sorteio com semente fixa: rodar de novo produz exatamente os mesmos arquivos.
 * - Datas são geradas em torno de DATA_REF. Em tempo de execução o apiFetch
 *   desloca todas as datas pela diferença entre DATA_REF e hoje, então a demo
 *   continua "atual" sem precisar regenerar.
 * - Coerência: progmetro e log são derivados do prog; protocolos referenciam
 *   os modelos e recursos gerados aqui.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA_REF = '2026-11-26'
const SEMENTE = 20261126
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib', 'mock', 'data')

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

/** PRNG determinístico (mulberry32). */
function criarRandom(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// `let`: cada bloco de dados troca de semente, para que acrescentar um bloco
// novo no fim não altere os dados já gerados pelos blocos anteriores.
let rnd = criarRandom(SEMENTE)
const entre = (min, max) => min + Math.floor(rnd() * (max - min + 1))
const escolher = (lista) => lista[Math.floor(rnd() * lista.length)]
const chance = (p) => rnd() < p
const arred = (n, passo) => Math.round(n / passo) * passo

const HORA = 3_600_000
const DIA = 24 * HORA
// Datas tratadas como horário local "de parede": usamos UTC só como relógio.
const REF = Date.parse(`${DATA_REF}T00:00:00Z`)
const iso = (ms) => new Date(ms).toISOString().slice(0, 19)
/** Arredonda para o múltiplo de 30 min mais próximo (programação real é em blocos). */
const meiaHora = (ms) => Math.round(ms / (HORA / 2)) * (HORA / 2)

function salvar(nome, dados) {
  writeFileSync(join(SAIDA, `${nome}.json`), JSON.stringify(dados, null, 2) + '\n')
  console.log(`${nome}.json`.padEnd(22), Array.isArray(dados) ? `${dados.length} registros` : '')
}

// ---------------------------------------------------------------------------
// Cadastros base
// ---------------------------------------------------------------------------

const RECURSOS = [
  { CodRecurso: 'IMP-01', CodSetor: '01-IMP', vel: 280 },
  { CodRecurso: 'IMP-02', CodSetor: '01-IMP', vel: 250 },
  { CodRecurso: 'IMP-03', CodSetor: '01-IMP', vel: 320 },
  { CodRecurso: 'IMP-04', CodSetor: '01-IMP', vel: 200 },
  { CodRecurso: 'LAM-01', CodSetor: '02-LAM', vel: 300 },
  { CodRecurso: 'LAM-02', CodSetor: '02-LAM', vel: 260 },
  { CodRecurso: 'LAM-03', CodSetor: '02-LAM', vel: 350 },
  { CodRecurso: 'REB-01', CodSetor: '03-REB', vel: 450 },
  { CodRecurso: 'REB-02', CodSetor: '03-REB', vel: 400 },
  { CodRecurso: 'REB-03', CodSetor: '03-REB', vel: 500 },
]
const porSetor = (setor) => RECURSOS.filter((r) => r.CodSetor === setor)

/** Atividades: código usado em prog.codAtiv e protocolo.codAtiv. */
const ATIV = { '01-IMP': '10', '02-LAM': '20', '03-REB': '30' }

// Cada produto lista os clientes (fictícios) que plausivelmente o compram.
const PRODUTOS = [
  { nome: 'Café Torrado e Moído 500g', laminado: true, clientes: ['Café Serra Azul', 'Alfa Alimentos'] },
  { nome: 'Café Tradicional 250g', laminado: true, clientes: ['Café Serra Azul'] },
  { nome: 'Leite em Pó Integral 400g', laminado: true, clientes: ['Beta Laticínios'] },
  { nome: 'Queijo Ralado 50g', laminado: true, clientes: ['Beta Laticínios'] },
  { nome: 'Biscoito Recheado Chocolate 140g', laminado: false, clientes: ['Biscoitos Aurora', 'Alfa Alimentos'] },
  { nome: 'Biscoito Cream Cracker 200g', laminado: false, clientes: ['Biscoitos Aurora'] },
  { nome: 'Batata Palha 120g', laminado: true, clientes: ['Snacks Crocante', 'Alfa Alimentos'] },
  { nome: 'Salgadinho Milho Queijo 45g', laminado: true, clientes: ['Snacks Crocante'] },
  { nome: 'Ração Cães Adultos 1kg', laminado: true, clientes: ['Pet Feliz Rações'] },
  { nome: 'Petisco Gatos 60g', laminado: true, clientes: ['Pet Feliz Rações'] },
  { nome: 'Picolé Morango', laminado: false, clientes: ['Sorvetes Polar'] },
  { nome: 'Pote Sorvete Napolitano - Tampa', laminado: false, clientes: ['Sorvetes Polar'] },
  { nome: 'Legumes Congelados 300g', laminado: false, clientes: ['Vale Verde Congelados'] },
  { nome: 'Pão de Queijo Congelado 1kg', laminado: true, clientes: ['Vale Verde Congelados', 'Doces Primavera'] },
  { nome: 'Macarrão Espaguete 500g', laminado: false, clientes: ['Massas Nonna', 'Alfa Alimentos'] },
  { nome: 'Macarrão Parafuso 500g', laminado: false, clientes: ['Massas Nonna'] },
  { nome: 'Lenço Umedecido 50un', laminado: true, clientes: ['Higiene Lume'] },
  { nome: 'Sabonete Líquido Refil 200ml', laminado: true, clientes: ['Higiene Lume'] },
  { nome: 'Cereal Matinal 300g', laminado: true, clientes: ['Grão Dourado Cereais'] },
  { nome: 'Granola Tradicional 800g', laminado: true, clientes: ['Grão Dourado Cereais', 'Doces Primavera'] },
]

const MATERIAIS_IMP = ['BOPP Transparente 20µm', 'BOPP Perolizado 30µm', 'PET Transparente 12µm', 'PEBD Branco 60µm']
const MATERIAIS_LAM = ['BOPP Metalizado 18µm', 'PE Transparente 70µm', 'PET Metalizado 12µm', 'PEBD Coex 80µm']
const MATERIAIS_REB = ['Laminado BOPP/BOPP Met.', 'Laminado PET/PE', 'Filme Monocamada Impresso']
const QUIM_IMP = ['Tinta NC Base Solvente', 'Tinta PU Base Solvente', 'Tinta Base Água']
const QUIM_LAM = ['Adesivo PU Sem Solvente', 'Adesivo PU Base Solvente']
const FORMATOS = ['Bobina 1 pista', 'Bobina 2 pistas', 'Bobina 3 pistas', 'Bobina 4 pistas']
const TIPOS_SERVICO = ['Repetição', 'Repetição', 'Repetição', 'Repetição_Alteração', 'Novo_Lay_Out', 'Amostra/Desenvolvimento', 'Corte_MP']
const DESVIOS = ['Aguardando aprovação de cor', 'Clichê em revisão', 'Material em inspeção', 'Ajuste de registro na última tiragem']

// Estruturas (CM): cada uma liga um cliente a um produto.
const ESTRUTURAS = Array.from({ length: 36 }, (_, i) => {
  const produto = PRODUTOS[i % PRODUTOS.length]
  return {
    codEstrutura: String(41000 + i * 7),
    cliente: escolher(produto.clientes),
    produto,
    pa: `PA-${String(70000 + i * 13).padStart(5, '0')}`,
    cores: entre(4, 9),
    cilindro: escolher([400, 450, 480, 520, 560, 600, 650]),
  }
})

// ---------------------------------------------------------------------------
// Ordens e programação (prog)
// ---------------------------------------------------------------------------

const prog = []
const fila = new Map(RECURSOS.map((r) => [r.CodRecurso, REF - 2 * DIA + 6 * HORA]))
let idProg = 1

/** Programa uma etapa da ordem no recurso, respeitando a fila e a etapa anterior. */
function programar(ordem, recurso, etapa, aPartirDe) {
  const setor = recurso.CodSetor
  const vel = recurso.vel
  const ini = meiaHora(Math.max(fila.get(recurso.CodRecurso), aPartirDe))
  const duracao = (ordem.qtdMetros / vel / 60) * 1.25 * HORA + 2 * HORA // + setup
  const fim = meiaHora(ini + duracao)
  // Folga até a próxima ordem da fila (fila mais apertada no curto prazo).
  const distancia = (ini - REF) / DIA
  const folga = distancia < 20 ? entre(2, 30) : entre(24, 220)
  fila.set(recurso.CodRecurso, fim + folga * HORA)

  const emAndamento = ini < REF && fim > REF - 12 * HORA
  const concluidaFrac = ini < REF ? (emAndamento ? rnd() * 0.8 : 1) : 0
  const qtdProduzida = arred(ordem.qtdMetros * concluidaFrac, 50)
  const proxima = ordem.rota[etapa + 1]

  prog.push({
    id: idProg++,
    numOrdem: ordem.numOrdem,
    codAtiv: ATIV[setor],
    codEstrutura: ordem.estrutura.codEstrutura,
    codItem: ordem.estrutura.pa.replace('PA-', ''),
    codRecurso: recurso.CodRecurso,
    descMaterial: setor === '01-IMP' ? ordem.matImp : setor === '02-LAM' ? ordem.matLam : ordem.matReb,
    descMaterialQuim: setor === '01-IMP' ? ordem.quimImp : setor === '02-LAM' ? ordem.quimLam : '',
    desvios: chance(0.12) ? escolher(DESVIOS) : '',
    docOk: chance(0.8) ? 'S' : 'N',
    drawback: chance(0.15) ? 'S' : 'N',
    dtEntrega: iso(ordem.entrega),
    dtFimPlan: iso(fim),
    dtIniPlan: iso(ini),
    imagempa: '',
    nomeCliente: ordem.estrutura.cliente,
    numReq: `REQ-${entre(10000, 99999)}`,
    pa: ordem.estrutura.pa,
    padraoCor: ordem.padraoCor,
    pendImp: setor === '01-IMP' ? '' : 'N',
    pendLam1: ordem.estrutura.produto.laminado && setor === '01-IMP' ? 'S' : 'N',
    pendLam2: 'N',
    pendLam3: 'N',
    printColor: `${ordem.estrutura.cores} cores`,
    printHeight: ordem.estrutura.cilindro,
    proximaAtiv: proxima ? ATIV[proxima] : 'EXP',
    produto: ordem.estrutura.produto.nome,
    qtdPlanejada: ordem.qtdMetros,
    qtdProduzida,
    qtdTotalKg: Math.round(ordem.qtdMetros * ordem.gramaturaKgPorMetro),
    serviceFormat: ordem.formato,
    tipoProduto: ordem.estrutura.produto.laminado ? 'Laminado' : 'Monocamada',
    unidade: 'M',
    tipoServico: ordem.tipoServico,
    velimp: setor === '01-IMP' ? vel : ordem.velImp,
    vellam: ordem.estrutura.produto.laminado ? (setor === '02-LAM' ? vel : ordem.velLam) : 0,
    velreb1: setor === '03-REB' ? vel : ordem.velReb,
  })
  return fim
}

// Datas-base das ordens espalhadas de -2 a +150 dias, em ordem crescente.
const TOTAL_ORDENS = 84
const bases = Array.from({ length: TOTAL_ORDENS }, () => REF + (rnd() * 152 - 2) * DIA).sort((a, b) => a - b)

bases.forEach((base, i) => {
  const estrutura = escolher(ESTRUTURAS)
  const rota = estrutura.produto.laminado ? ['01-IMP', '02-LAM', '03-REB'] : ['01-IMP', '03-REB']
  const qtdMetros = arred(entre(8_000, 60_000), 500)
  const ordem = {
    numOrdem: String(261000 + i * 3 + entre(0, 2)),
    estrutura,
    rota,
    qtdMetros,
    gramaturaKgPorMetro: (estrutura.produto.laminado ? 0.07 : 0.035) * (0.8 + rnd() * 0.4),
    padraoCor: chance(0.25) ? 'S' : 'N',
    tipoServico: escolher(TIPOS_SERVICO),
    formato: escolher(FORMATOS),
    matImp: escolher(MATERIAIS_IMP),
    matLam: escolher(MATERIAIS_LAM),
    matReb: estrutura.produto.laminado ? escolher(MATERIAIS_REB.slice(0, 2)) : MATERIAIS_REB[2],
    quimImp: escolher(QUIM_IMP),
    quimLam: escolher(QUIM_LAM),
    velImp: escolher(porSetor('01-IMP')).vel,
    velLam: escolher(porSetor('02-LAM')).vel,
    velReb: escolher(porSetor('03-REB')).vel,
    entrega: 0,
  }
  let cursor = base
  rota.forEach((setor, etapa) => {
    // Escolhe o recurso do setor com a fila mais curta (com um pouco de sorte).
    const recurso = porSetor(setor)
      .map((r) => ({ r, t: fila.get(r.CodRecurso) + rnd() * 3 * DIA }))
      .sort((a, b) => a.t - b.t)[0].r
    if (etapa === 0) ordem.entrega = Date.parse(iso(base + entre(20, 40) * DIA).slice(0, 10) + 'T00:00:00Z')
    cursor = programar(ordem, recurso, etapa, cursor + (etapa === 0 ? 0 : entre(4, 30) * HORA))
  })
  // Entrega nunca antes do fim da última etapa.
  if (ordem.entrega < cursor + DIA) {
    const entrega = Date.parse(iso(cursor + entre(2, 6) * DIA).slice(0, 10) + 'T00:00:00Z')
    for (const p of prog) if (p.numOrdem === ordem.numOrdem) p.dtEntrega = iso(entrega)
  }
})

// ---------------------------------------------------------------------------
// progmetro: saldo em metros por linha programada
// ---------------------------------------------------------------------------

const setorDe = new Map(RECURSOS.map((r) => [r.CodRecurso, r.CodSetor]))
const progmetro = prog
  .filter((p) => p.qtdPlanejada > p.qtdProduzida)
  .map((p, i) => ({
    id: i + 1,
    CodRecurso: p.codRecurso,
    DtIniPlan: p.dtIniPlan,
    QTD_SALDO: p.qtdPlanejada - p.qtdProduzida,
    CodSetor: setorDe.get(p.codRecurso),
  }))

// ---------------------------------------------------------------------------
// log: reprogramações de data de início (valorAnterior -> valorNovo)
// ---------------------------------------------------------------------------

const SENTINELA = '2000-01-01T00:00:00'
const log = []
let idLog = 1
for (const p of prog) {
  const ini = Date.parse(p.dtIniPlan + 'Z')
  if (ini < REF - DIA) continue // ordens já começadas não recebem log
  // Toda ordem nasce com um insert (valorAnterior sentinela) — o front ignora.
  const criacao = REF - entre(12, 40) * DIA - entre(0, 23) * HORA
  log.push({
    idLog: idLog++, tabela: 'PROG', coluna: 'DtIniPlan', numOrdem: p.numOrdem, recurso: p.codRecurso,
    valorAnterior: SENTINELA, valorNovo: iso(ini), dataHora: iso(criacao),
  })
  if (!chance(0.35)) continue

  // 1 a 4 alterações; a última termina na data atual da programação.
  const n = entre(1, 4)
  const datas = [ini]
  for (let k = 0; k < n; k++) datas.unshift(meiaHora(datas[0] + (chance(0.5) ? 1 : -1) * entre(6, 96) * HORA))
  // Momentos das alterações: entre a criação e ontem, em ordem crescente.
  const limite = REF - DIA
  const momentos = Array.from({ length: n }, () => criacao + rnd() * (limite - criacao)).sort((a, b) => a - b)
  for (let k = 0; k < n; k++) {
    const quando = Math.floor(momentos[k] / 60_000) * 60_000
    log.push({
      idLog: idLog++, tabela: 'PROG', coluna: 'DtIniPlan', numOrdem: p.numOrdem, recurso: p.codRecurso,
      valorAnterior: iso(datas[k]), valorNovo: iso(datas[k + 1]), dataHora: iso(quando),
    })
  }
}
// Ajusta os valores do insert para a primeira data da cadeia de alterações.
for (const ordem of new Set(log.map((l) => `${l.numOrdem}|${l.recurso}`))) {
  const [numOrdem, recurso] = ordem.split('|')
  const linhas = log.filter((l) => l.numOrdem === numOrdem && l.recurso === recurso)
  if (linhas.length > 1) linhas[0].valorNovo = linhas[1].valorAnterior
}

// ---------------------------------------------------------------------------
// Modelos e protocolos
// ---------------------------------------------------------------------------

const col = (id, nome, tipo = 'texto') => ({ id, nome, tipo })

const MODELOS_DEF = [
  {
    nome: 'Parâmetros de Impressão',
    colunas: [col('param', 'Parâmetro'), col('valor', 'Valor'), col('tol', 'Tolerância')],
    linhas: [
      { label: 'Velocidade (m/min)', obrigatorio: true },
      { label: 'Temperatura de secagem (°C)', obrigatorio: true },
      { label: 'Tensão desbobinador (N)' },
      { label: 'Tensão rebobinador (N)' },
      { label: 'Viscosidade da tinta (s Copo Zahn 2)' },
      { label: 'Tratamento corona (dyn/cm)', codRecursos: ['IMP-01', 'IMP-03'] },
      { label: 'Pressão do raclete (bar)', codRecursos: ['IMP-02', 'IMP-04'] },
    ],
    valores: (rec) => [
      { valor: String(entre(180, 300)), tol: '± 10' },
      { valor: String(entre(55, 75)), tol: '± 5' },
      { valor: String(entre(80, 140)), tol: '± 10' },
      { valor: String(entre(90, 160)), tol: '± 10' },
      { valor: String(entre(18, 24)), tol: '± 2' },
      ...(['IMP-01', 'IMP-03'].includes(rec) ? [{ valor: '≥ 38', tol: '—' }] : []),
      ...(['IMP-02', 'IMP-04'].includes(rec) ? [{ valor: (1.5 + rnd()).toFixed(1), tol: '± 0,2' }] : []),
    ],
  },
  {
    nome: 'Parâmetros de Laminação',
    colunas: [col('param', 'Parâmetro'), col('valor', 'Valor'), col('tol', 'Tolerância')],
    linhas: [
      { label: 'Adesivo', obrigatorio: true },
      { label: 'Gramatura de adesivo (g/m²)', obrigatorio: true },
      { label: 'Temperatura do cilindro laminador (°C)' },
      { label: 'Pressão de laminação (bar)' },
      { label: 'Tempo de cura (h)' },
    ],
    valores: () => [
      { valor: escolher(QUIM_LAM), tol: '—' },
      { valor: (1.6 + rnd()).toFixed(1), tol: '± 0,2' },
      { valor: String(entre(40, 60)), tol: '± 3' },
      { valor: (3 + rnd() * 2).toFixed(1), tol: '± 0,5' },
      { valor: String(escolher([24, 48, 72])), tol: '—' },
    ],
  },
  {
    nome: 'Rebobinagem e Corte',
    colunas: [col('param', 'Parâmetro'), col('valor', 'Valor'), col('obs', 'Observação')],
    linhas: [
      { label: 'Largura da bobina (mm)', obrigatorio: true },
      { label: 'Diâmetro externo máx. (mm)' },
      { label: 'Diâmetro do tubete (pol)' },
      { label: 'Emendas por bobina (máx.)' },
      { label: 'Sentido de desbobinamento' },
    ],
    valores: () => [
      { valor: String(entre(18, 70) * 10), obs: '' },
      { valor: String(escolher([300, 350, 400])), obs: '' },
      { valor: escolher(['3', '6']), obs: '' },
      { valor: String(entre(0, 2)), obs: 'Sinalizar com fita vermelha' },
      { valor: `Posição ${entre(1, 8)}`, obs: 'Conforme desenho do cliente' },
    ],
  },
  {
    nome: 'Controle de Qualidade',
    colunas: [col('item', 'Item'), col('espec', 'Especificação'), col('metodo', 'Método'), col('freq', 'Frequência')],
    linhas: [
      { label: 'Registro de cores' },
      { label: 'Delta E vs. padrão', obrigatorio: true },
      { label: 'Aderência da tinta' },
      { label: 'Solvente residual (mg/m²)' },
    ],
    valores: () => [
      { espec: '≤ 0,2 mm', metodo: 'Lupa conta-fios', freq: 'Início e a cada bobina' },
      { espec: '≤ 2,0', metodo: 'Espectrofotômetro', freq: 'Início de cada OP' },
      { espec: 'Sem arrancamento', metodo: 'Teste de fita', freq: 'Início de cada OP' },
      { espec: '≤ 10', metodo: 'Cromatografia', freq: 'Por lote' },
    ],
  },
]

const criacaoCadastro = (diasAtras) => iso(REF - diasAtras * DIA + entre(8, 17) * HORA)

// Logins que aparecem como autores de cadastros (todos existem em usuarios.json).
// Escolhidos por índice, sem consumir o sorteio.
const AUTORES = ['demo', 'ana.ribeiro', 'carla.mendes', 'diego.alves']
const autor = (i) => AUTORES[i % AUTORES.length]

const modelos = MODELOS_DEF.map((m, i) => ({
  id: i + 1,
  nome: m.nome,
  corpo: JSON.stringify({ colunas: m.colunas, linhas: m.linhas.map(({ label, codRecursos, obrigatorio }) => ({
    label, ...(codRecursos ? { codRecursos } : {}), ...(obrigatorio ? { obrigatorio } : {}),
  })) }),
  criadoPor: autor(i),
  criadoEm: criacaoCadastro(entre(120, 200)),
  alteradoPor: i % 2 === 0 ? autor(i + 1) : null,
  alteradoEm: i % 2 === 0 ? criacaoCadastro(entre(10, 60)) : null,
  ativo: 1,
}))

/** Monta um grupo do protocolo com os valores padrão do modelo para o recurso. */
function grupo(modeloIdx, codRecurso, extras = []) {
  const def = MODELOS_DEF[modeloIdx]
  const valores = def.valores(codRecurso)
  return {
    grupoId: modeloIdx + 1,
    linhas: [
      ...valores.map((v) => ({ padrao: true, valores: v })),
      ...extras,
    ],
  }
}

const PROTOCOLOS_DEF = [
  { rec: 'IMP-01', grupos: (r) => [grupo(0, r), grupo(3, r)] },
  { rec: 'IMP-02', grupos: (r) => [grupo(0, r), grupo(3, r, [{ label: 'Verificar código de barras', valores: { espec: 'Grau A', metodo: 'Leitor verificador', freq: 'A cada bobina' } }])] },
  { rec: 'IMP-03', grupos: (r) => [grupo(0, r)] },
  { rec: 'IMP-04', grupos: (r) => [grupo(0, r), grupo(3, r)] },
  { rec: 'LAM-01', grupos: (r) => [grupo(1, r)] },
  { rec: 'LAM-02', grupos: (r) => [grupo(1, r), grupo(3, r)] },
  { rec: 'REB-01', grupos: (r) => [grupo(2, r)] },
  { rec: 'REB-02', grupos: (r) => [grupo(2, r, [{ label: 'Etiqueta de identificação', valores: { valor: 'Lado externo', obs: 'Modelo do cliente' } }])] },
]

const protocolos = PROTOCOLOS_DEF.map((p, i) => {
  // Nome do protocolo a partir de um produto que realmente roda nesse recurso.
  const exemplo = prog.find((x) => x.codRecurso === p.rec)
  return {
    id: i + 1,
    nome: `${p.rec} — ${exemplo ? exemplo.produto : 'Padrão'}`,
    codRecurso: p.rec,
    codAtiv: ATIV[setorDe.get(p.rec)],
    corpo: JSON.stringify({ grupos: p.grupos(p.rec) }),
    criadoPor: autor(i),
    criadoEm: criacaoCadastro(entre(30, 90)),
    alteradoPor: i % 3 === 0 ? autor(i + 2) : null,
    alteradoEm: i % 3 === 0 ? criacaoCadastro(entre(2, 20)) : null,
  }
})

// ---------------------------------------------------------------------------
// Dados de prioridade média: usuários, ligações protocolo↔estrutura e
// sequenciamento de cores. Semente própria (ver comentário de `rnd`).
// ---------------------------------------------------------------------------

rnd = criarRandom(SEMENTE + 1)

/** Estrutura no formato de types/Estrutura, a partir do cadastro base. */
const estruturaDto = (e) => ({
  codEstrutura: e.codEstrutura,
  descricao: e.produto.nome,
  nomeCliente: e.cliente,
  tipoProduto: e.produto.laminado ? 'Laminado' : 'Monocamada',
})
const estruturaPorCod = new Map(ESTRUTURAS.map((e) => [e.codEstrutura, e]))

/** Estruturas distintas que aparecem na programação de um recurso. */
const estruturasDoRecurso = (codRecurso) =>
  [...new Set(prog.filter((p) => p.codRecurso === codRecurso).map((p) => p.codEstrutura))]
    .map((cod) => estruturaPorCod.get(cod))

// usuarios ------------------------------------------------------------------

const usuarios = [
  { login: 'demo', nome: 'Usuário Demo', perfil: 'ADMIN', ativo: 1, dias: 400 },
  { login: 'ana.ribeiro', nome: 'Ana Ribeiro', perfil: 'PROTOCOLOS', ativo: 1, dias: 380 },
  { login: 'carla.mendes', nome: 'Carla Mendes', perfil: 'ADMIN', ativo: 1, dias: 360 },
  { login: 'diego.alves', nome: 'Diego Alves', perfil: 'PROTOCOLOS', ativo: 1, dias: 250 },
  { login: 'bruno.lima', nome: 'Bruno Lima', perfil: 'IMAGENS', ativo: 1, dias: 210 },
  { login: 'fernanda.costa', nome: 'Fernanda Costa', perfil: 'IMAGENS', ativo: 1, dias: 120 },
  { login: 'gustavo.prado', nome: 'Gustavo Prado', perfil: 'PROTOCOLOS', ativo: 0, dias: 300 },
  { login: 'helena.martins', nome: 'Helena Martins', perfil: 'IMAGENS', ativo: 0, dias: 280 },
].map(({ dias, ...u }, i) => ({ id: i + 1, ...u, criadoEm: criacaoCadastro(dias) }))

// pe: cada protocolo ligado a 2–4 estruturas que rodam no seu recurso ------------

const pe = []
for (const p of protocolos) {
  const candidatas = estruturasDoRecurso(p.codRecurso)
  const n = Math.min(candidatas.length, entre(2, 4))
  const escolhidas = [...candidatas].sort(() => rnd() - 0.5).slice(0, n)
  for (const e of escolhidas) pe.push({ id: pe.length + 1, protocolo: p, estrutura: estruturaDto(e) })
}

// seqcores: ordem das cores nas estações de impressão (só impressoras) --------

const CORES_BASE = ['Ciano', 'Magenta', 'Amarelo', 'Preto']
const CORES_ESPECIAIS = ['Vermelho Especial', 'Verde Especial', 'Azul Especial', 'Laranja Especial', 'Dourado', 'Prata', 'Marrom Café']
const colSeq = [col('estacao', 'Estação'), col('cor', 'Cor'), col('anilox', 'Anilox (BCM)', 'numero'), col('lineatura', 'Lineatura (LPI)', 'numero')]

const seqcores = []
for (const rec of porSetor('01-IMP').map((r) => r.CodRecurso)) {
  // ~60% das estruturas de cada impressora têm sequenciamento cadastrado.
  for (const e of estruturasDoRecurso(rec).filter(() => chance(0.6))) {
    const transparente = /BOPP Transparente|PET Transparente/.test(
      prog.find((p) => p.codRecurso === rec && p.codEstrutura === e.codEstrutura)?.descMaterial ?? '')
    const especiais = [...CORES_ESPECIAIS].sort(() => rnd() - 0.5)
    const cores = [
      ...(transparente ? ['Branco'] : []),
      ...CORES_BASE,
      ...especiais,
    ].slice(0, e.cores + (transparente ? 1 : 0)) // N cores do CM (+ branco de fundo)
    cores.push('Verniz')
    const indice = seqcores.length
    seqcores.push({
      id: indice + 1,
      codEstrutura: e.codEstrutura,
      codRecurso: rec,
      corpo: JSON.stringify({
        colunas: colSeq,
        linhas: cores.map((cor, k) => ({
          label: `${k + 1}`,
          valores: [cor, String(cor === 'Verniz' ? escolher([8, 10, 12]) : escolher([2.5, 3, 3.5, 4.5])), String(cor === 'Verniz' ? escolher([120, 150]) : escolher([800, 900, 1000, 1200]))],
        })),
      }),
      dataInclusao: criacaoCadastro(entre(20, 150)),
      dataAlteracao: chance(0.3) ? criacaoCadastro(entre(1, 19)) : null,
      userInclusao: autor(indice),
      userAlteracao: null,
    })
    const ultimo = seqcores[seqcores.length - 1]
    if (ultimo.dataAlteracao) ultimo.userAlteracao = autor(indice + 1)
  }
}

// ---------------------------------------------------------------------------
// Dados de prioridade baixa: estruturas, itens de estoque, componentes (PA),
// cores do CM e empenho de materiais. Semente própria.
// ---------------------------------------------------------------------------

rnd = criarRandom(SEMENTE + 2)

// estrutura: todas as estruturas cadastradas -----------------------------------

const estrutura = ESTRUTURAS.map(estruturaDto)

// componentes: PAs de cada estrutura (coluna PA da tabela principal) -----------

const componentes = []
for (const e of ESTRUTURAS) {
  componentes.push({ id: componentes.length + 1, codEstrutura: e.codEstrutura, componente: e.produto.nome, codItem: e.pa })
  if (chance(0.25)) {
    componentes.push({
      id: componentes.length + 1,
      codEstrutura: e.codEstrutura,
      componente: `${e.produto.nome} (${escolher(['Promocional', 'Exportação', 'Leve 3 Pague 2'])})`,
      codItem: `${e.pa}-B`,
    })
  }
}

// itensestoque: cadastro de itens (matérias-primas + PAs) -----------------------

const TINTAS = ['Branco', ...CORES_BASE, ...CORES_ESPECIAIS].flatMap((cor) =>
  QUIM_IMP.map((base) => `${base.replace('Tinta ', 'Tinta ' + cor + ' ')}`))
const MATERIAS_PRIMAS = [
  ...MATERIAIS_IMP, ...MATERIAIS_LAM, ...QUIM_LAM,
  ...TINTAS, 'Verniz Sobreimpressão Brilho', 'Verniz Sobreimpressão Fosco',
  'Solvente Acetato de Etila', 'Solvente Álcool Etílico',
  'Tubete Papelão 3"', 'Tubete Papelão 6"',
]
const codMp = new Map(MATERIAS_PRIMAS.map((desc, i) => [desc, `MP-${String(1001 + i)}`]))

const apelido = (nome) => nome.split(' ').filter((p) => p.length > 2).slice(0, 2).join(' ').toUpperCase()
const itensestoque = [
  ...MATERIAS_PRIMAS.map((desc) => ({ codItem: codMp.get(desc), descricao: desc, status: 'Ativo', apelido: '' })),
  ...componentes.map((c) => ({
    codItem: c.codItem,
    descricao: c.componente,
    status: chance(0.08) ? 'Inativo' : 'Ativo',
    apelido: chance(0.7) ? apelido(c.componente) : '',
  })),
]

// cores: lista de cores do CM (CoresModal). Reaproveita o sequenciamento da
// estrutura quando existir, para as duas telas mostrarem as mesmas cores. --------

const nomeTinta = (cor, base) => cor.startsWith('Verniz') ? 'Verniz Sobreimpressão Brilho' : base.replace('Tinta ', `Tinta ${cor} `)
const cores = []
for (const e of ESTRUTURAS) {
  const seq = seqcores.find((s) => s.codEstrutura === e.codEstrutura)
  const lista = seq
    ? JSON.parse(seq.corpo).linhas.map((l) => l.valores[0])
    : [...CORES_BASE, ...[...CORES_ESPECIAIS].sort(() => rnd() - 0.5)].slice(0, e.cores).concat('Verniz')
  const base = escolher(QUIM_IMP)
  lista.forEach((cor, k) => {
    cores.push({
      id: cores.length + 1,
      codEstrutura: e.codEstrutura,
      descMaterial: nomeTinta(cor, base),
      sequencia: k + 1,
      observacoes: cor === 'Branco' ? 'Fundo (filme transparente)'
        : CORES_ESPECIAIS.includes(cor) ? escolher(['Conferir com padrão físico', 'Cor do logotipo', '']) : '',
    })
  })
}

// empenho: materiais reservados para cada etapa da programação -------------------

const empenho = []
const empenhar = (p, desc, quantidade, unidade) =>
  empenho.push({ id: empenho.length + 1, codItem: codMp.get(desc), descricao: desc, quantidade, unidade, numOrdem: p.numOrdem, codAtivUso: p.codAtiv })
const coresPorEstrutura = new Map()
for (const c of cores) coresPorEstrutura.set(c.codEstrutura, [...(coresPorEstrutura.get(c.codEstrutura) ?? []), c])

for (const p of prog) {
  if (chance(0.1)) continue // ~10% ainda sem empenho (aparece "—" na tabela)
  const kg = p.qtdTotalKg
  if (p.codAtiv === ATIV['01-IMP']) {
    empenhar(p, p.descMaterial, Math.round(kg * 0.55), 'KG')
    for (const c of (coresPorEstrutura.get(p.codEstrutura) ?? []).slice(0, 3)) {
      empenhar(p, c.descMaterial, Math.max(5, Math.round(kg * 0.015)), 'KG')
    }
    empenhar(p, 'Solvente Acetato de Etila', Math.max(10, Math.round(kg * 0.03)), 'KG')
  } else if (p.codAtiv === ATIV['02-LAM']) {
    empenhar(p, p.descMaterial, Math.round(kg * 0.4), 'KG')
    empenhar(p, p.descMaterialQuim, Math.max(5, Math.round(kg * 0.02)), 'KG')
  } else {
    empenhar(p, escolher(['Tubete Papelão 3"', 'Tubete Papelão 6"']), Math.max(2, Math.round(p.qtdPlanejada / 4000)), 'UN')
  }
}

// ---------------------------------------------------------------------------
// Gravação
// ---------------------------------------------------------------------------

mkdirSync(SAIDA, { recursive: true })
salvar('meta', { dataReferencia: DATA_REF })
salvar('codrecurso', RECURSOS.map(({ CodRecurso, CodSetor }) => ({ CodRecurso, CodSetor })))
salvar('prog', prog)
salvar('progmetro', progmetro)
salvar('log', log)
salvar('modelos', modelos)
salvar('protocolos', protocolos)
salvar('usuarios', usuarios)
salvar('pe', pe)
salvar('seqcores', seqcores)
salvar('estrutura', estrutura)
salvar('componentes', componentes)
salvar('itensestoque', itensestoque)
salvar('cores', cores)
salvar('empenho', empenho)
