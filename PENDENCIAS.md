# Pendências — versão demo pública

Este projeto é uma cópia do `programacao_frontend` adaptada para ser publicada no GitHub com dados fictícios.

---

## 1. Setup inicial

- [x] Rodar no terminal:
  ```
  cd programacao_frontend_demo
  git init
  git add .
  git commit -m "chore: initial copy from programacao_frontend"
  ```
- [x] Instalar dependências: `npm install`
- [x] Criar `.env.local` com:
  ```
  NEXT_PUBLIC_DEMO=true
  ```

---

## 2. Mecanismo de mock

- [x] `lib/mock/index.ts` — exporta `apiFetch(path, init)` e `IS_DEMO`. Em modo demo devolve um `Response` montado a partir do JSON da rota (delay de 300ms, respeita `AbortSignal`, filtra por query param e simula paginação do Spring); fora do demo faz `fetch(NEXT_PUBLIC_API_URL + path)`.
- [x] `lib/mock/data/*.json` — criados com `[]` (preenchidos no item 3)
- [x] Todos os hooks em `hooks/` usam `apiFetch('/rota')` no lugar de `fetch(...)`
- [x] Páginas e componentes (`app/**`, `components/**`, `lib/baixarImagem.ts`) também usam `apiFetch`; rotas `/codAtiv/all`, `/protocolo/{id}` e `/seq/getSeq` adicionadas ao mock. Ficam de fora só o login (curto-circuitado no `AuthContext`) e as URLs de `<img>` (sem imagens no demo)

Para adicionar uma rota ao mock: incluir uma entrada `[regex do path, handler]` em `ROTAS`. Rota sem mock retorna 404 e loga `[demo] rota sem mock` no console.

---

## 3. Dados fictícios por hook

Os JSONs são gerados por `npm run mock:gerar` (`scripts/gerar-mock.mjs`, semente fixa → resultado sempre igual). Para novos arquivos, estender o script em vez de editar JSON à mão.

- Datas geradas em torno de `meta.json → dataReferencia`; o `apiFetch` desloca todas as datas pela diferença até hoje (01/01/2000, sentinela, não muda), então a demo não envelhece.
- `progmetro` e `log` são derivados do `prog`; protocolos usam os modelos e recursos gerados → coerência garantida.
- Volume atual: 10 recursos (3 setores), 84 ordens / 208 linhas de prog, ~74 ordens com alterações no log, 4 modelos, 8 protocolos, 8 usuários, 28 ligações protocolo↔estrutura, 37 sequenciamentos de cores, 36 estruturas, 49 PAs, 101 itens de estoque, 277 cores de CM, 494 empenhos.
- Cada bloco de dados usa uma semente própria: acrescentar um bloco novo no fim do script não altera os JSONs já gerados.

| Hook | Arquivo JSON | Prioridade |
|---|---|---|
| `useCodRecurso` | `codrecurso.json` | ✅ Feito |
| `useProgMetro` | `progmetro.json` | ✅ Feito |
| `useProg` | `prog.json` | ✅ Feito |
| `useLog` | `log.json` | ✅ Feito |
| `useModelos` | `modelos.json` | ✅ Feito (validar na tela após o login demo) |
| `useProtocolos` | `protocolos.json` | ✅ Feito (validar na tela após o login demo) |
| `useProtocoloEstruturas` | `pe.json` | ✅ Feito — cada protocolo ligado a 2–4 estruturas que rodam no seu recurso; 35 linhas do prog ganham link de protocolo na coluna Produto |
| `useUsuarios` | `usuarios.json` | ✅ Feito — 8 usuários (inclui `demo`; 2 inativos); todo `criadoPor`/`alteradoPor`/`userInclusao` existe aqui |
| `useSeqCores` | `seqcores.json` | ✅ Feito — só impressoras; ~60% das estruturas de cada IMP; N cores do CM (+ branco em filme transparente) + verniz |
| `useEstrutura` | `estrutura.json` | ✅ Feito — todas as 36 estruturas; paginação e busca simuladas no mock |
| `useItensEstoque` | `itensestoque.json` | ✅ Feito — matérias-primas (`MP-xxxx`) + todos os PAs; 7 inativos |
| `useEmpenho` | `empenho.json` | ✅ Feito — por etapa: filme + tintas + solvente (IMP), filme + adesivo (LAM), tubetes (REB); ~85% das linhas do prog |
| `useComponentes` | `componentes.json` | ✅ Feito — 1 PA por estrutura, ~25% com um segundo PA (variante) |
| `useCores` | `cores.json` | ✅ Feito — mesma lista do sequenciamento quando a estrutura tem um; senão CMYK + especiais + verniz |
| `useRecursosPorOrdem` | — (derivado de `prog.json`) | ✅ Feito |
| `useImagensExistentes` | — (lista vazia no mock) | ✅ Feito — sem imagens na demo |

**Coerência entre JSONs** (checada por script): todo `CodRecurso`, `numOrdem`, `codEstrutura`, PA, item de empenho e autor referenciado existe no seu cadastro de origem.

---

## 4. Autenticação demo

Login fixo: em modo demo o visitante já entra logado.

- [x] `AuthContext` usa `USUARIO_DEMO` (`login: 'demo'`, `nome: 'Usuário Demo'`, `perfil: 'ADMIN'`) desde o primeiro render, sem chamar API nem ler `localStorage`; `entrar`/`sair` não fazem nada
- [x] Header (desktop e mobile) esconde "Trocar senha" e "Sair" no modo demo
- [x] `login: 'demo'` existe em `usuarios.json` e é um dos autores dos cadastros gerados

---

## 5. Mutações (salvar/excluir)

- [x] Toda escrita (POST/PUT/DELETE) via `apiFetch` em modo demo retorna 200 sem gravar nada, ecoando o corpo JSON enviado (+ `id` do path), então telas que leem a resposta (ex.: `protocolo/update`) seguem funcionando
- [x] A cada escrita o `apiFetch` dispara o evento `demo:escrita`; `components/DemoAviso.tsx` (montado no `app/layout.tsx`) mostra o aviso "Modo demo — As alterações não são salvas" por 4s
- Botões continuam habilitados de propósito: o visitante consegue explorar os fluxos de criar/editar/excluir. Como nada é gravado, as listas recarregadas voltam ao estado original

---

## 6. Limpeza antes de publicar

- [x] `CLAUDE.md`, `AGENTS.md` e `.claude/` saíram do repositório (`git rm --cached` + `.gitignore`), mas continuam no disco para o Claude Code seguir usando
- [x] Remover IP interno do `next.config.ts` (`allowedDevOrigins: []`)
- [x] `basePath` só é aplicado se `NEXT_PUBLIC_BASE_PATH` estiver preenchido; vazio por padrão
- [x] Varredura de IPs, URLs, e-mails e termos de empresa/servidor/ERP no código: nada encontrado
- [x] Rótulo "Cód. Metrics" (nome de sistema real) trocado por "Cód. Estrutura" em todas as telas, inclusive nos nomes de variáveis
- [x] `public/` só tinha os SVGs padrão do create-next-app, sem uso → removidos. `app/icon.svg` é genérico
- [ ] Antes do primeiro push: o histórico ainda contém `CLAUDE.md`/`AGENTS.md` nos commits antigos, e os commits levam o nome/e-mail do `git config` local. Se não quiser isso público, reescrever o histórico em um commit inicial único (ainda não há remote, então é seguro)

---

## 7. README público

- [x] `README.md`: o que é o projeto, cada tela e seus recursos, stack, como rodar, variáveis de ambiente, como funciona o modo demo, regeneração dos dados e estrutura de pastas
- [x] Link "Demo online" no topo do README
- [ ] (Opcional) Screenshots

---

## 8. Publicar no GitHub

- [x] Repositório público criado e `main` enviada: https://github.com/tarcisobandeira/programacao_frontend_demo
- [x] Modo demo ligado por padrão (só desliga com `NEXT_PUBLIC_DEMO=false`), então o deploy não precisa de variável de ambiente
- [x] `npm run build` de produção passando
- [x] Deploy na Vercel: https://programacaofrontenddemo.vercel.app (cada push na `main` publica de novo)
- [x] Link do deploy no topo do README e no campo "Website" do repositório

---

## Ordem sugerida de execução

1. Setup inicial (item 1)
2. Mecanismo de mock (item 2)
3. Dados de alta prioridade (item 3) + autenticação demo (item 4)
4. Testar navegação completa no modo demo
5. Mutações (item 5)
6. Dados de média/baixa prioridade (item 3)
7. Limpeza (item 6) + README (item 7)
8. Publicar (item 8)
