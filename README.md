# Programação de Produção — Demo

Painel web para acompanhar a **programação de produção** de uma indústria de embalagens flexíveis: o que cada máquina vai produzir, quando, para qual cliente, com quais materiais e seguindo quais parâmetros técnicos (protocolos).

> **🔗 Demo online:** _em breve_ <!-- substituir pelo link do deploy -->

Esta é a **versão demo pública**: todos os dados são **fictícios**, gerados por script, e nenhuma alteração é gravada. É possível navegar por todas as telas, inclusive as administrativas, sem login.

---

## Telas

### Visão geral (`/`)

Tela inicial. Mostra o **saldo de metros a produzir** de cada máquina, mês a mês, nos próximos 6 meses.

- Máquinas agrupadas por setor (**Impressoras**, **Laminadoras**, **Rebobinadeiras**), com subtotal por setor e total geral.
- Clicar em uma máquina (na tabela ou na barra lateral) abre a programação dela.

### Programação da máquina (`/?r=IMP-01`)

Fila de ordens de produção (OPs) da máquina, em ordem de início.

- **Duas vistas:**
  - **Simples:** datas, OP, cliente, produto, tipo de serviço, quantidades e materiais.
  - **Completa:** todos os campos, agrupados em identificação, cliente/produto, datas, quantidades, serviço/impressão, velocidades, pendências e controle.
- **Histórico de alterações:** um sino com seta indica OPs que tiveram a data de início reprogramada.
  - ↑ vermelho: a OP foi antecipada.
  - ↓ verde: a OP foi adiada.
  - Clicar no sino abre o histórico completo (de → para, com data e hora de cada mudança).
- **Materiais empenhados:** as colunas *Cód. Item* e *Material* mostram os materiais reservados para aquela etapa (filme, tintas, adesivo, tubetes…).
- **Cores:** a coluna de cor abre a lista de cores da estrutura (CM), na ordem de impressão.
- **Protocolo:** quando existe um protocolo ligado à estrutura, à máquina e à atividade, o produto vira um link para a ficha técnica.
- **Destaque** das OPs com padrão de cor aprovado.
- **Busca** por ordem, cliente, produto, atividade ou estrutura. Ela filtra a tabela e também a barra lateral: só ficam habilitadas as máquinas que têm o termo procurado na programação.
- **Paginação** a cada 100 linhas e **impressão** da lista com layout próprio.
- **Celular:** a tabela vira cartões expansíveis.

### Protocolos (`/protocolo`)

Central das fichas técnicas de produção, organizada em quatro abas:

| Aba | Conteúdo |
|---|---|
| **Protocolo** | Fichas técnicas por máquina e atividade: parâmetros de processo (velocidade, temperatura, tensões…) e de qualidade. Permite ver, editar, duplicar e excluir. |
| **Modelo** | Templates usados para montar protocolos: colunas, linhas padrão, linhas que só valem para certas máquinas e linhas obrigatórias. |
| **Seq. Cores** | Sequenciamento de cores por estrutura e impressora: cor de cada estação, anilox e lineatura. |
| **Ligação** | Quais estruturas (produtos) usam cada protocolo. É isso que cria o link de protocolo na tela de programação. |

Telas ligadas a esta área:

- **Novo protocolo** (`/protocolo/nova`) e **edição** (`/protocolo/{id}`): escolher a máquina e a atividade, adicionar modelos, preencher os valores, reordenar por arrastar e soltar e incluir linhas extras.
- **Visualizar/imprimir** (`/protocolo/ver/{id}`): ficha formatada para impressão, com as estruturas ligadas e, para impressoras, o sequenciamento de cores.
- **Sequenciamento de cores** (`/protocolo/seq/novo` e `/protocolo/seq/{id}`): editor da tabela de estações, com colunas e linhas configuráveis.

### Imagens (`/imagem/pa` e `/imagem/cm`)

Cadastro de imagens de **PA** (produto acabado) e **CM** (estrutura), com busca paginada e ações de enviar, substituir, excluir e visualizar (zoom e arraste). Na demo não há imagens cadastradas.

### Usuários (`/admin`)

Gestão de usuários: lista com busca, criação, edição, troca de perfil e ativação/desativação.

- Um admin não pode alterar outro admin.
- Perfis disponíveis:
  - **ADMIN:** acesso total.
  - **PROTOCOLOS:** área de protocolos.
  - **IMAGENS:** área de imagens.

### Recursos gerais

- Tema **claro/escuro** e **tamanho da fonte** da tabela ajustáveis no cabeçalho. A escolha fica salva no navegador.
- Layout **responsivo**, com menu e seleção de máquina próprios para celular.
- Acesso a cada área controlado pelo **perfil** do usuário.

---

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- TypeScript
- [Moment.js](https://momentjs.com) para datas

---

## Rodando localmente

Requisitos: **Node.js 20+** e npm.

```bash
npm install
cp .env.example .env.local   # já vem com NEXT_PUBLIC_DEMO=true
npm run dev
```

Abra <http://localhost:3000>.

### Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `NEXT_PUBLIC_DEMO` | ligado | Modo demo (dados fictícios, sem backend). Fica ligado sempre que a variável não for `false`. |
| `NEXT_PUBLIC_API_URL` | — | URL da API real. Usada só com `NEXT_PUBLIC_DEMO=false`. |
| `NEXT_PUBLIC_BASE_PATH` | vazio | Subcaminho onde o app é servido (ex.: `/programacao`). |

---

## Como funciona o modo demo

Toda chamada à API passa por `apiFetch` ([`lib/mock/index.ts`](lib/mock/index.ts)). Com o modo demo ligado:

- **Leituras:** respondidas a partir dos JSONs em [`lib/mock/data/`](lib/mock/data), com um pequeno atraso para simular a rede. Filtros, buscas e paginação são simulados.
- **Datas sempre atuais:** os dados são gerados em torno de uma data de referência, e cada resposta desloca as datas pela diferença até hoje. A programação nunca fica "no passado".
- **Escritas** (salvar, editar, excluir): retornam sucesso sem gravar nada, e a tela mostra o aviso *"Modo demo — As alterações não são salvas"*.
- **Login:** o visitante já entra como `Usuário Demo` (perfil ADMIN).

### Regenerando os dados

Os dados fictícios são gerados por [`scripts/gerar-mock.mjs`](scripts/gerar-mock.mjs), com semente fixa (o resultado é sempre o mesmo) e coerência entre os arquivos: as mesmas máquinas, ordens, estruturas e usuários aparecem em todas as telas.

```bash
npm run mock:gerar
```

---

## Estrutura

```
app/          páginas (App Router)
components/   componentes de interface (tabelas, modais, cabeçalho, barra lateral)
config/       definição das colunas das vistas Simples e Completa
context/      autenticação e estado global (máquina selecionada, tema, fonte)
hooks/        busca de dados por endpoint (programação, log, protocolos…)
lib/mock/     camada do modo demo (apiFetch + dados fictícios)
scripts/      gerador dos dados fictícios
types/        tipos das entidades da API
```
