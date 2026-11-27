/**
 * Camada de acesso à API com suporte ao modo demo.
 *
 * - apiFetch('/lista/prog?codRecurso=X') → em modo normal, faz fetch em
 *   NEXT_PUBLIC_API_URL + path; em modo demo (padrão; NEXT_PUBLIC_DEMO=false desliga), devolve
 *   um Response montado a partir dos JSONs em lib/mock/data, após um pequeno
 *   delay para simular rede. Os hooks continuam tratando res.ok / res.json()
 *   normalmente, então polling, abort e filtros funcionam igual nos dois modos.
 * - Os JSONs são carregados por import dinâmico: fora do modo demo eles nunca
 *   são baixados.
 */

import meta from './data/meta.json'

/** Modo demo ligado por padrão; só desliga com NEXT_PUBLIC_DEMO=false explícito. */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO !== 'false'

const DELAY_MS = 300

type Rota = (params: URLSearchParams, match: RegExpMatchArray) => Promise<unknown>

/** Carrega um JSON de lib/mock/data como lista genérica. */
const carregar = async (nome: string): Promise<Record<string, unknown>[]> =>
  (await import(`./data/${nome}.json`)).default as Record<string, unknown>[]

const texto = (v: unknown) => String(v ?? '').trim()
const contem = (v: unknown, termo: string) => texto(v).toLowerCase().includes(termo)

/** Filtra por igualdade de um campo, quando o parâmetro vier preenchido. */
const filtrarPor = (nome: string, campo: string, param: string): Rota => async (params) => {
  const lista = await carregar(nome)
  const valor = params.get(param)
  return valor ? lista.filter((item) => texto(item[campo]) === valor) : lista
}

/** Simula a resposta paginada do Spring ({ content, totalElements, totalPages }). */
const paginado = (nome: string, camposBusca: string[]): Rota => async (params) => {
  const page = Number(params.get('page') ?? 0)
  const size = Number(params.get('size') ?? 20)
  const q = texto(params.get('q')).toLowerCase()
  const lista = (await carregar(nome)).filter(
    (item) => !q || camposBusca.some((c) => contem(item[c], q)),
  )
  return {
    content: lista.slice(page * size, (page + 1) * size),
    totalElements: lista.length,
    totalPages: Math.ceil(lista.length / size),
  }
}

/** Rotas GET atendidas pelo mock. A ordem importa: a primeira que casar vence. */
const ROTAS: [RegExp, Rota][] = [
  [/^\/lista\/codrecurso$/, () => carregar('codrecurso')],
  [/^\/lista\/progmetro$/, () => carregar('progmetro')],
  // Busca de recursos por Nº ordem, cliente, produto, atividade ou estrutura.
  [/^\/lista\/prog\/recurso$/, async (params) => {
    const q = texto(params.get('q')).toLowerCase()
    const campos = ['numOrdem', 'nomeCliente', 'produto', 'codAtiv', 'codEstrutura']
    const prog = await carregar('prog')
    const achados = prog.filter((p) => campos.some((c) => contem(p[c], q)))
    return [...new Set(achados.map((p) => texto(p.codRecurso)))]
  }],
  [/^\/lista\/prog$/, filtrarPor('prog', 'codRecurso', 'codRecurso')],
  [/^\/lista\/log$/, filtrarPor('log', 'recurso', 'recurso')],
  [/^\/lista\/cores$/, filtrarPor('cores', 'codEstrutura', 'codEstrutura')],
  [/^\/lista\/usuario$/, () => carregar('usuarios')],
  [/^\/lista\/empenho$/, () => carregar('empenho')],
  [/^\/lista\/estrutura$/, paginado('estrutura', ['codEstrutura', 'descricao', 'nomeCliente'])],
  [/^\/lista\/itensEstoque$/, paginado('itensestoque', ['codItem', 'descricao', 'apelido'])],
  [/^\/modelo\/all\/ativo$/, () => carregar('modelos')],
  [/^\/protocolo\/lista\/all$/, () => carregar('protocolos')],
  [/^\/pe\/all$/, () => carregar('pe')],
  [/^\/seq\/all$/, () => carregar('seqcores')],
  [/^\/componente\/all$/, () => carregar('componentes')],
  [/^\/imagens\/existentes\/(PA|CM)$/, async () => []],
  // Atividades distintas presentes na programação.
  [/^\/codAtiv\/all$/, async () => {
    const codigos = [...new Set((await carregar('prog')).map((p) => texto(p.codAtiv)))].sort()
    return codigos.map((codAtiv, i) => ({ id: i + 1, codAtiv }))
  }],
  [/^\/protocolo\/(\d+)$/, async (_, m) =>
    (await carregar('protocolos')).find((p) => String(p.id) === m[1])],
  [/^\/seq\/getSeq$/, async (params) =>
    (await carregar('seqcores')).find((s) =>
      texto(s.codEstrutura) === params.get('codEstrutura') && texto(s.codRecurso) === params.get('codRecurso'))],
]

// ---------------------------------------------------------------------------
// Escritas (POST/PUT/DELETE): nada é gravado. A resposta simula sucesso,
// ecoando o corpo enviado (com o id do path, quando houver), e a página é
// avisada via evento para mostrar "Modo demo — alterações não são salvas".
// ---------------------------------------------------------------------------

export const EVENTO_ESCRITA_DEMO = 'demo:escrita'

function respostaEscrita(path: string, init?: RequestInit): unknown {
  let corpo: Record<string, unknown> = {}
  if (typeof init?.body === 'string') {
    try { corpo = JSON.parse(init.body) } catch { /* corpo não-JSON */ }
  }
  const id = path.match(/\/(\d+)(?:\/|$)/)?.[1]
  return { ...corpo, ...(id ? { id: Number(id) } : {}) }
}

/** Espera `ms`, rejeitando com AbortError se o signal for abortado antes. */
function esperar(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    const abortar = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    if (signal?.aborted) return abortar()
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abortar)
      resolve()
    }, ms)
    signal?.addEventListener('abort', abortar, { once: true })
  })
}

// ---------------------------------------------------------------------------
// Datas "vivas": os JSONs são gerados em torno de meta.dataReferencia
// (scripts/gerar-mock.mjs). Cada resposta tem as datas deslocadas pela
// diferença, em dias, entre essa referência e hoje — a demo não envelhece.
// ---------------------------------------------------------------------------

const RE_DATA = /^(\d{4})-(\d{2})-(\d{2})((?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?)$/
const DIA_MS = 86_400_000

function diasDesdeReferencia(): number {
  const [y, m, d] = meta.dataReferencia.split('-').map(Number)
  const hoje = new Date()
  return Math.round(
    (Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - Date.UTC(y, m - 1, d)) / DIA_MS,
  )
}

/** Desloca uma data ISO em `dias`, preservando a hora. 01/01/2000 é sentinela e não muda. */
function deslocarData(valor: string, dias: number): string {
  const r = RE_DATA.exec(valor)
  if (!r) return valor
  const [, y, m, d, resto] = r
  if (y === '2000' && m === '01' && d === '01') return valor
  const nova = new Date(Date.UTC(+y, +m - 1, +d + dias)).toISOString().slice(0, 10)
  return nova + resto
}

function deslocarDatas<T>(dado: T, dias: number): T {
  if (dias === 0) return dado
  if (typeof dado === 'string') return deslocarData(dado, dias) as T
  if (Array.isArray(dado)) return dado.map((v) => deslocarDatas(v, dias)) as T
  if (dado && typeof dado === 'object') {
    return Object.fromEntries(
      Object.entries(dado).map(([k, v]) => [k, deslocarDatas(v, dias)]),
    ) as T
  }
  return dado
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

async function mockFetch(path: string, init?: RequestInit): Promise<Response> {
  await esperar(DELAY_MS, init?.signal)

  const url = new URL(path, 'http://demo.local')
  const metodo = (init?.method ?? 'GET').toUpperCase()

  if (metodo !== 'GET') {
    window.dispatchEvent(new CustomEvent(EVENTO_ESCRITA_DEMO, { detail: { metodo, path: url.pathname } }))
    return json(respostaEscrita(url.pathname, init))
  }

  for (const [padrao, rota] of ROTAS) {
    const match = url.pathname.match(padrao)
    if (!match) continue
    const dados = await rota(url.searchParams, match)
    if (dados === undefined) return json({ message: 'Não encontrado' }, 404)
    return json(deslocarDatas(dados, diasDesdeReferencia()))
  }

  console.warn(`[demo] rota sem mock: ${metodo} ${url.pathname}`)
  return json({ message: 'Rota não disponível no modo demo' }, 404)
}

/**
 * Substituto do fetch para chamadas à API. Recebe só o path (ex.: '/lista/prog').
 */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (IS_DEMO) return mockFetch(path, init)
  return fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, init)
}
