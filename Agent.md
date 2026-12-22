# Agent.md: Painel de Ordens de Serviço (NPP)

Guia para pessoas e IAs que vão continuar este projeto. Descreve o que existe no código em **22/12/2026**: regras de negócio, dados, design, implementação, decisões e pendências.

- **Leia primeiro:** seções 1 a 4. Elas evitam quase todos os erros possíveis aqui.
- **Uso do painel (visão do usuário):** `README.md`.
- **`AGENTS.md` e `CLAUDE.md`** são só a porta de entrada das ferramentas de IA. Os detalhes ficam apenas aqui, para não haver versões divergentes.
- **Ao mudar uma regra ou criar uma tela, atualize este arquivo e o `README.md`.**

---

## 1. Resumo

Painel web para acompanhar e gerenciar as ordens de serviço (OS) de manutenção da rede elétrica. A única fonte é a aba **`BASE_PCP_CARTEIRA`** da planilha `../backlog_manut.xlsx`.

| Item | Valor |
|---|---|
| Tecnologia | HTML + SCSS + JavaScript puro (sem framework, sem biblioteca em tempo de execução) |
| Como abre | Dois cliques em `index.html` (`file://`), sem servidor |
| Backend | Não existe. Tudo roda no navegador |
| Onde ficam as alterações | `localStorage` e `IndexedDB` do navegador; a planilha nunca é alterada |
| Idioma | Português do Brasil: interface, comentários e documentação |
| Dependência de desenvolvimento | `sass` (Dart Sass) |
| Dependência do extrator | Python 3 com `pandas` e `openpyxl` |
| Controle de versão | Git, na pasta `painel-os/`; repositório **privado** `pndsmaia/painel-os-npp` no GitHub, branch `main`. A planilha de origem não é versionada; `data/ordens.js` (dados reais) é, por isso o repositório não deve ficar público |

### Regras que não podem ser quebradas

1. **Usar só a aba `BASE_PCP_CARTEIRA`.** A primeira versão usou outro arquivo e foi refeita por isso.
2. **OS e serviço são coisas diferentes.** OS = 1 linha da base. Serviços = **soma da coluna `QTD`**.
3. **Só OS pendente com prazo no mês atual pode ser programada**, e nunca para o mês seguinte. O calendário mostra só OS com prazo no período selecionado.
4. **Redistribuir e resetar afetam só as OS filtradas.**
5. **Filtros são de seleção múltipla e interligados** (opções sem OS somem).
6. **A Visão geral sempre abre no mês atual**, pela coluna `PRAZO`.
7. **Precisa funcionar por `file://`:** nada de `fetch` de arquivo local, módulos ES (`type="module"`) ou CDN de script.
8. **Nenhum dado da base sai do navegador.** O texto do WhatsApp vai pela área de transferência, nunca pela URL.
9. **Todo valor da planilha inserido em HTML passa por `esc()`.**
10. **Não editar `css/main.css` nem `data/ordens.js` à mão.** Os dois são gerados.

---

## 2. Estado atual e cuidados

### Modo de teste ligado
`data/ordens.js` foi gerado com `npm run dados:teste`. A pedido do usuário, **5.298 linhas `PENDENTE` que já tinham `DATA_EXEC` contam como `EXECUTADO`** e levam em `obs` um texto iniciado por `TESTE:`. A planilha não mudou. A barra lateral mostra "MODO TESTE".

Para voltar ao original: `npm run dados`. **Não faça isso sem o usuário pedir.**

### Troca de base e ajustes do usuário
Os ajustes feitos no painel são ligados à **posição da linha** (`b0`, `b1`…). `overlay.base` guarda o `geradoEm` da base a que pertencem. Quando a base muda, `migrateOverlay` religa cada ajuste à mesma OS (OS + prazo + defeito + alimentador + placa + chave):
- **Botão Atualizar base:** compara a base em uso com o arquivo escolhido.
- **`data/ordens.js` gerado de novo:** ao abrir, `chooseBase()` compara com a cópia do arquivo anterior, guardada no IndexedDB (`copia` / `copiaEm`).

Ajuste de OS que não existe na base nova sai, e o painel avisa. Se não houver cópia anterior (por exemplo, o navegador bloqueou o IndexedDB), o painel mantém os ajustes por posição e pede para conferir os agendamentos. A cópia só existe depois que o painel foi aberto ao menos uma vez com esta versão. **Não remova `overlay.base` nem a cópia.**

### Problema conhecido
`TODAY` é calculado ao abrir. Uma aba aberta após a meia-noite fica com a data antiga até recarregar.

### Corrigidos em 21/12/2026
- Ordenar ou paginar a lista de OS perdia o período herdado. Use sempre `ordersList()` para redesenhar essa lista.
- Trocar de página não voltava a lista ao topo.
- Gerar `data/ordens.js` de novo podia ligar ajustes à OS errada.
- "Sem direcionamento" ignorava o período de prazo aplicado.

### Ideias oferecidas e não aprovadas
Não implemente sem pedido: campo separado de "Data programada"; mostrar cada OS executada uma única vez no calendário/PDF; atualização automática à meia-noite; trocar o título da aba do navegador ("· Neoenergia"); nunca dividir um alimentador entre dias.

---

## 3. Dados

### Fluxo
```
backlog_manut.xlsx ──(scripts/extrair_dados.py)──► data/ordens.js ──► window.OS_DATA ─┐
arquivo .xlsx/.csv ──(js/importar.js, no navegador)──► IndexedDB ─────────────────────┤
                                                                                      ▼
                                       BASE + overlay (localStorage) ──► loadData() ──► DB[]
```
`chooseBase()` usa a base mais recente (`geradoEm`) entre o arquivo importado e `data/ordens.js`.

### Formato de `window.OS_DATA`
```js
{ geradoEm, fonte, aba, teste, total, campos: [...], dic: [strings], cols: { campo: [índices] } }
// valor da linha i no campo f:
dic[cols[f][i]]
```
Todos os valores são **strings**; vazio é `''`. Datas são `AAAA-MM-DD`, então podem ser comparadas como texto.

### Coluna da planilha → campo do painel

| Planilha | Campo | Planilha | Campo |
|---|---|---|---|
| OS_CORRECAO | `os` | STATUS | `status` |
| CLASSIFICACAO | `classificacao` | STATUS_CLICK | `sclick` |
| RECURSO_EXECUTOR | `executor` | VALID_EXEC_CLICK | `vclick` |
| REGIAO | `regiao` | CONTABILIZA_PM | `contabpm` |
| ALIMENTADOR | `alim` | EMPRESA | `empresa` |
| CH_DIRECIONADORA | `chave` | NOME_PLANO | `plano` |
| PLACA | `placa` | TURMA_EXECUTORA | `turma` |
| PRIORIDADE | `prioridade` | UCS | `ucs` |
| DEFEITO | `desc` | CLASE_UCS (grafia da planilha) | `classeucs` |
| QTD | `qtd` | RECURSO_REAL | `recreal` |
| ICD | `icd` | PLANO_QUALIDADE | `planoqual` |
| ICD_FORMAL | `icdf` | ESCALA | `escala` |
| POT_DESLIGAMENTO | `potdeslig` | HH_ASSOC | `hh` |
| RECURSO | `recurso` | PRAZO | `prazo` |
| TIPO_DEFEITO | `tipo` | DATA_EXEC | `prog` e `exec` |

- `prog` recebe sempre a `DATA_EXEC`; `exec` só é preenchido quando o status é `EXECUTADO`.
- `obs` só existe no painel (exportado como `OBSERVACAO_PAINEL`).
- Calculados em `derive()`: `serv` (DEFEITO sem criticidade e quantidade) e `crit` (ALTA/MÉDIA/BAIXA). Ex.: `ÁRVORE > PODA MT > ALTO(A) = 3` → serviço `ÁRVORE > PODA MT`, criticidade `ALTA`.
- **O mapeamento e a limpeza existem em dois lugares:** `scripts/extrair_dados.py` e `js/importar.js`. Mudou um, mude o outro.

### Retrato da base atual (com o modo de teste ligado)

| Medida | Valor |
|---|---|
| Linhas | 31.674 |
| OS distintas | 22.699 |
| Executadas / pendentes | 23.612 / 8.062 |
| Pendentes sem data | 8.062 (todas) |
| Prazos | 30/09/2024 a 31/12/2026 |
| Regiões | Vitória da Conquista, Guanambi, Brumado, Itapetinga |
| Tipos de defeito | PODA, ESTRUTURAL, FAIXA, CHECK ELO, EXTRAS, OUTROS, CADASTRO |
| Executores | EPS, PROPRIO, PRONTIDAO |

### Particularidades
- **A mesma OS aparece em várias linhas**, uma por prazo mensal. Por isso, linhas ≠ OS distintas.
- **`DATA_EXEC` em linha pendente** é, na prática, a data em que a OS foi executada depois, vista na linha do prazo antigo. Foi o que motivou o modo de teste.
- **`QTD` não tem unidade única:** FAIXA é em m², PODA em árvores. Somar tipos diferentes distorce totais e rankings.
- Existem vazios em TIPO_DEFEITO, EMPRESA, TURMA_EXECUTORA etc.; os agrupamentos mostram "Não informado".

---

## 4. Regras de negócio

### Situação da OS
| Situação | Regra | Função |
|---|---|---|
| Executada | `status === 'EXECUTADO'` | `isExec` |
| Atrasada | não executada e `prazo < hoje` | `isLate` |
| Pendente | as demais | `stateOf` → `exec` / `late` / `pend` |

"Atrasada" é um tipo de pendente: os totais de pendentes **incluem** as atrasadas. No calendário e no PDF, porém, as duas são contadas separadas.

**Dia no calendário** (`dayOf`): executada → `exec` (ou `prog` na falta); pendente → `prog`.

### Período
- Visão geral, Serviços e Calendário filtram por **`PRAZO`** e compartilham o mesmo período (`state.range`). Atalhos: mês anterior, atual, próximo, trimestre, ano, tudo, ou De/Até.
- Equipes filtra por **data de execução** e tem período próprio.
- **Calendário** (`calList()` = filtros + período): cada OS aparece no dia de `dayOf`, mas só se o **prazo** estiver no período. Vale também para a gaveta do dia, "Executar todas", PDF, CSV, redistribuir e resetar.
  - `showMonth`: se o período é um mês inteiro, as setas e "Hoje" trocam o período junto; num intervalo maior, só mudam o mês exibido, até sair do intervalo. `syncCalToRange` faz o caminho inverso.
  - `renderCalInfo` informa quantas OS do período estão no mês exibido, em outros meses (ex.: prazo em dezembro, executada em novembro) e sem data.
- Clicar num KPI abre a lista de OS com o período herdado (`state.ordRange`, chip removível). Pelo menu lateral, a lista abre sem período.

### OS × Serviços
`state.measure` é `'os'` (cada linha vale 1) ou `'serv'` (vale `num(r.qtd)`). `weight(r)` aplica a medida aos números da Visão geral.

### Meta do período (`metaInfo`)
```
meta até ontem = total do período ÷ dias do período × dias decorridos até ontem
% da meta      = executados ÷ meta até ontem × 100
```
Exemplo validado pelo usuário, no dia 21 de um mês de 31 dias: `581 ÷ ((946 ÷ 31) × 20) × 100 = 95,2%`.
- Vale para mês, trimestre, ano, tudo e intervalo livre, em dias **corridos**.
- "Tudo" vai do menor ao maior prazo das OS filtradas.
- Período encerrado usa todos os dias; período futuro mostra "—".
- Segue os filtros e a medida OS/Serviços.

### Filtros interligados
Campos: REGIAO, TIPO_DEFEITO, RECURSO, RECURSO_EXECUTOR, PRIORIDADE, mais a busca de texto.
- Dentro de um campo vale **OU**; entre campos vale **E**.
- `facetCounts()` calcula as opções de cada campo considerando todos os **outros** filtros, a busca e o período (nas telas que o usam).
- Valor já selecionado continua visível mesmo com contagem 0.
- A lista de campos fica em `FILTERS`. Para um filtro novo: item em `FILTERS`, chave em `state.f`, `<div class="ms" data-key="…">` no HTML e nome em `filterLines()`.

### Agendamento no calendário
- **Só pendente com prazo no mês atual pode ser programada** (`podeProgramar`), inclusive no painel lateral. As demais são recusadas ao arrastar e, no formulário, ficam com a data programada travada; os outros campos continuam editáveis. Marcar como executada é livre.
- O botão **+** e "Agendar neste dia" só existem nos dias do mês atual.
- Programações antigas de OS com outro prazo não são apagadas.
- Arrastar uma pendente grava `prog`; arrastar uma executada grava `exec` (`reschedule`).
- `violaMesAtual` bloqueia, ao arrastar e no formulário, OS pendente com prazo no mês atual indo para depois do último dia do mês.
- "Executada" pelo botão rápido grava como execução a data programada, se já passou, ou hoje.

### Redistribuir mês (`planRedistribution`)
1. Entram as OS **filtradas, pendentes e com prazo no mês atual**, dentro do período selecionado. Se o período não inclui o mês atual, os botões ficam desativados.
2. Janela: da data inicial (padrão hoje, nunca antes) ao último dia do mês. Nenhuma passa do próprio prazo; se o prazo já venceu, vai o quanto antes.
3. Padrões: seg–sex, sem feriados nacionais, equilibrar por nº de OS, só OS sem programação válida, agrupar por alimentador.
4. **Agrupamento:** OS do mesmo alimentador e mesmo limite de prazo formam um bloco. Os mais urgentes vêm primeiro; depois, os maiores.
5. Bloco de até **1,25 × a média diária** fica inteiro em um dia: um em que o alimentador já está, se couber, ou o menos carregado.
6. Bloco maior ocupa dias **seguidos**, na sequência menos carregada.
7. OS mantidas entram como carga fixa. Há prévia antes de aplicar e "Desfazer".

Prioridade definida pelo usuário: **manter o alimentador junto vale mais do que dividir por igual.** Não há OS nos dias bloqueados, salvo quando nenhum dia permitido existe antes do prazo.

### Resetar (`planReset`)
- **Só a redistribuição:** volta à data anterior; OS movida à mão depois é mantida.
- **Todos os agendamentos do mês:** volta à data da base, inclusive o que foi agendado à mão.
- Usa `overlay.redist[id] = { de, para }`. Nunca altera executadas.

### Equipes
- `uniqueExecs`: a mesma **OS + data de execução conta uma vez**. Fica a linha que já veio executada da planilha, antes da linha de teste; depois, a de prazo mais recente.
- Semana de **segunda a domingo**. Abre no período mais recente com execução.
- Ordena por nº de OS (padrão), QTD ou HH. OS sem `TURMA_EXECUTORA` fica fora, e a tela informa quantas.
- No detalhe da turma, os quadros de semana, mês, trimestre e ano partem da última execução dela no período escolhido.

### Relatório Sem direcionamento
`PRIORIDADE = SEM DIRECIONAMENTO` **e** `PLANO_QUALIDADE = SIM`. Colunas, nesta ordem: `REGIAO, ALIMENTADOR, CH_DIRECIONADORA, OS_CORRECAO, PRIORIDADE, QTD, TIPO_DEFEITO`. 

Obedece a **todos os filtros aplicados**: os cinco campos, a busca, o serviço e o **período de prazo**. O período já vem ligado nas telas que o usam (`viewUsesRange()`: Visão geral, Serviços, Calendário e lista de OS com período); nas outras, começa em "Todos os prazos". A janela permite alternar entre os dois e mostra os filtros usados.

Referência na base atual: 1.268 linhas em todos os prazos, 357 em 2026 e 60 em dezembro/2026.

---

## 5. Arquivos

```
NPP/
├── backlog_manut.xlsx            planilha de origem (não alterar)
├── sem_direcionamento_…xlsx      relatório já entregue
└── painel-os/
    ├── index.html                estrutura de todas as telas
    ├── Agent.md                  documentação técnica completa (fonte única)
    ├── AGENTS.md / CLAUDE.md     entrada para IAs; apontam para o Agent.md
    ├── README.md                 documentação de uso
    ├── package.json              comandos
    ├── css/main.css              GERADO a partir de scss/
    ├── data/ordens.js            GERADO a partir da planilha
    ├── js/
    │   ├── importar.js           window.OSImport    { read, build, store }
    │   ├── relatorio.js          window.OSRelatorio { report }
    │   ├── exportar.js           window.OSExport    { xlsx, csv }
    │   └── app.js                aplicação (IIFE única, carregada por último)
    ├── scripts/extrair_dados.py  planilha → data/ordens.js
    └── scss/                     estilos
```
Ordem dos scripts no HTML: `ordens.js`, `importar.js`, `relatorio.js`, `exportar.js`, `app.js`.

### Módulos auxiliares
- **`importar.js`**: lê XLSX (ZIP + XML, com `DecompressionStream`) e CSV sem biblioteca. Detecta separador e codificação do CSV, datas `dd/mm/aaaa`, ISO e número de série do Excel. Colunas obrigatórias em `REQUIRED`; as demais só geram aviso. Recusa `.xls` antigo ou com senha.
- **`relatorio.js`**: escreve PDF A4 paisagem do zero, com Helvetica e texto em Windows-1252. `report(dados)` devolve `{ pages, blob() }`.
- **`exportar.js`**: `xlsx(aba, cabecalho, linhas)` e `csv(cabecalho, linhas)`. Valores `number` saem como número; no CSV, `;` como separador, vírgula decimal e BOM UTF-8.

### Mapa do `app.js` (na ordem do arquivo)

| Parte | Principais nomes |
|---|---|
| Utilidades e ícones | `$`, `$$`, `esc`, `fmtN`, `fmtQ`, `fmtH`, `fmtD`, `iso`, `parseISO`, `addDays`, `num`, `TODAY`, `ICONS`, `icon` |
| Dados e gravação | `EDITABLE`, `SHEET_COLS`, `overlay`, `persist`, `loadData`, `migrateOverlay`, `derive`, `saveRecord`, `deleteRecord` |
| Estado e filtros | `state`, `bump`, `filtered`, `setRange`, `rangeList`, `FILTERS`, `facetCounts`, `buildFilters`, `setFilter` |
| Navegação | `TITLES`, `go`, `render` |
| Visão geral | `metaInfo`, `renderDashboard`, `GROUPS`, `renderTrend` |
| Lista de OS | `tabList`, `sorted`, `ordersList`, `renderOrders`, `rowHTML` |
| Calendário | `calList`, `renderCalendar`, `renderCalInfo`, `showMonth`, `podeProgramar`, `renderSide`, `openDay`, `renderDrawer`, `reschedule` |
| Redistribuir e resetar | `feriados`, `planRedistribution`, `openRedistribute`, `planReset`, `openResetRedist` |
| Ações e formulário | `markDone`, `markDayDone`, `openForm` |
| Serviços | `aggregateServices`, `renderServices`, `openService` |
| Exportação | `exportCSV`, `saveBlob` |
| Equipes | `teamRange`, `uniqueExecs`, `rankTeams`, `renderTeams`, `openTeam`, `exportTeams` |
| Relatórios | `openSemDir`, `reportData`, `openReport`, `zapText`, `openZap` |
| Importação | `useBase`, `importBase` |
| Base da aplicação | `toast`, `bindEvents`, `chooseBase`, `boot` |

---

## 6. Como o código funciona

**Ciclo:** muda o estado → `bump()` (invalida o cache de `filtered()`) → `render()` → redesenha só a tela ativa (`state.view`). Alterou `DB` ou `state.f`? **Chame `bump()` antes de `render()`**. `saveRecord` e `deleteRecord` já chamam.

**Armazenamento**

| Local | Chave | Conteúdo |
|---|---|---|
| localStorage | `neo-painel-os-carteira-v2` | `{ edits, created, deleted, seq, redist, base }` |
| IndexedDB | banco `neo-painel-os`, store `base`, chave `atual` | `{ base, overlay }` do arquivo importado |
| IndexedDB | mesmo store, chaves `copia` e `copiaEm` | último `data/ordens.js` aberto e o `geradoEm` dele |

- `edits[id]` guarda uma cópia de todos os campos de `EDITABLE`. OS criada no painel tem id `u…`; linha da base, `b<posição>`.
- Mudou o formato do overlay? Mantenha compatibilidade ou o usuário perde os ajustes.
- Limpar os dados do site apaga ajustes e base importada. Eles não são compartilhados entre navegadores ou computadores.

**Alterações em lote:** `holdPersist = true` → vários `saveRecord` → `holdPersist = false; persist()`.

**Desfazer:** guarde o valor antes (`pick(r)`) e passe a função como 4º argumento de `toast(titulo, sub, tipo, desfazer)`. Tipos: `ok`, `warn`, `danger`.

**Janela modal:** crie `div.modal > .modal__box` com `modal__head`, `modal__body` e `modal__foot`; anexe em `#layer`; feche por `[data-close]`, clique fora e `m._close` (usado pelo Esc). Copie de `openSemDir`, o exemplo mais simples.

**Tela nova:** botão `data-view` no menu, `<section class="view" id="view-…">`, título em `TITLES`, chamada em `render()`, eventos em `bindEvents()` e, se usar prazo, ajuste em `go()` e `viewUsesRange()`.

**Atalhos:** `/` busca, `N` nova OS, `Esc` fecha, `←`/`→` trocam o mês no calendário.

---

## 7. Design

Visual inspirado na Neoenergia: verdes da marca, superfícies claras, cantos arredondados e animações suaves. O nome no menu lateral é **"NPP - Núcleo de Produção e Produtividade"**, no lugar de "Neoenergia", a pedido do usuário.

### Cores (`scss/_variables.scss`)

| Uso | Variável | Cor |
|---|---|---|
| Verde principal | `$neo-green` | `#00A443` |
| Executada / botões | `$neo-green-700` | `#00843D` |
| Verdes escuros | `$neo-green-800` / `900` / `950` | `#006B32` / `#004A24` / `#002E17` |
| Lima de apoio | `$neo-lime` / `$neo-lime-300` | `#8DC63F` / `#C3E08E` |
| Fundos verdes claros | `$neo-mint` / `$neo-mint-50` | `#E6F5EC` / `#F3FAF5` |
| Pendente | `$neo-amber` | `#E0A21A` |
| Atrasada / erro | `$neo-red` | `#D7263D` |
| Acentos | `$neo-orange` / `$neo-blue` | `#F39200` / `#2B7BD9` |
| Texto | `$ink-900` a `$ink-100` | `#0F1F17` a `#EDF2EE` |
| Fundo da página | `$bg` | `#F4F7F5` |

**Verde = executada, âmbar = pendente, vermelho = atrasada, em todas as telas.** Sempre com texto ou ícone junto, nunca só a cor. Algumas cores estão repetidas em `index.html`, `app.js`, `relatorio.js` e `exportar.js`; ao mudar a paleta, procure pelo código hexadecimal.

### Tipografia, medidas e movimento
- **Montserrat** (interface) e **JetBrains Mono** (códigos de OS, alimentador e placa, classe `.mono`), do Google Fonts. Sem internet, usa fontes do sistema.
- Texto base 14px; raios 8 / 14 / 20 / 28px; barra lateral 264px (84px recolhida); topo 76px.
- Quebras de tela: 1200, 900 e 640px, com os mixins `up()` e `down()`.
- Animações em `_animations.scss`, com `$ease-out` e `$ease-spring`. `prefers-reduced-motion` é respeitado.

### Arquivos SCSS
| Arquivo | Conteúdo |
|---|---|
| `_variables`, `_mixins`, `_base`, `_animations` | tokens, `card`, `focus-ring`, `truncate`, `scrollbar`, `stagger`, estilos gerais |
| `_layout` | menu lateral, topo, busca, filtros `.ms`, abertura |
| `_components` | `.btn`, `.icon-btn`, `.badge`, `.tag`, `.card`, `.segmented`, `.toast`, `.empty` |
| `_dashboard` | `.hero`, `.ring`, `.kpi`, `.period`, `.group-by`, gráficos |
| `_table` | `.table`, `.pager`, tabela de serviços |
| `_calendar` | calendário e painel lateral de OS |
| `_modal` | janelas, gaveta do dia, formulário, redistribuição, importação, WhatsApp |
| `_teams` | pódio, ranking e detalhe da turma |

Padrões: nomes BEM (`bloco__parte--variação`), estados com `is-*`, reaproveitar componentes antes de criar. Textos diretos, números em pt-BR (`1.234,5`) e datas `dd/mm/aaaa`. Gráficos são SVG ou HTML/CSS próprios, sem biblioteca.

---

## 8. O que foi implementado

| Tela / função | O que faz |
|---|---|
| **Visão geral** | KPIs, % executado, meta, OS × Serviços, execução por região / alimentador / turma / empresa / classificação / prioridade, agenda, execuções dos últimos 45 dias e pendentes por defeito |
| **Pendentes / Executadas / Todas** | lista com abas (inclui Atrasadas), ordenação, paginação de 50, concluir e editar |
| **Serviços** | agrupa por DEFEITO: executadas × pendentes, OS distintas, QTD, HH e criticidade |
| **Equipes** | pódio, ranking e detalhe da turma, com exportação XLSX |
| **Calendário** | mapa de calor, gaveta do dia, arrastar e soltar, painel "OS para agendar" |
| **Redistribuir mês / Resetar** | ver seção 4 |
| **Relatório PDF** | mês exibido, com filtros, calendário e lista de OS opcional |
| **WhatsApp** | texto da Visão geral, completo ou resumido, com seções à escolha e edição |
| **Atualizar base** | importa XLSX/CSV, religa os ajustes e permite voltar à base anterior |
| **Nova OS / editar / excluir** | formulário com campos obrigatórios `os, regiao, alim, tipo, prazo` e, para pendente com prazo no mês atual, `prog` |
| **Exportar CSV** | acompanha a tela: OS (colunas da planilha), serviços ou ranking |
| **Sem direcionamento** | relatório XLSX/CSV |

### Evolução dos pedidos
1. Painel inicial em HTML/SCSS com calendário, executadas e pendentes.
2. Mês atual por padrão e intervalo pela coluna PRAZO.
3. **Refeito** com a planilha correta e só a aba `BASE_PCP_CARTEIRA`.
4. Filtros múltiplos e interligados; Executor, Recurso e Defeito adicionados.
5. Tela Serviços e, depois, a medida por QTD (OS ≠ serviços).
6. Agrupamento por prioridade e anel de meta, estendido a todos os períodos.
7. Painel lateral do calendário com arrastar e soltar.
8. Modo de teste.
9. Redistribuição do mês, agrupamento por alimentador e reset.
10. Importação de XLSX/CSV pela tela.
11. Nome NPP no menu, PDF do calendário e texto para WhatsApp.
12. Equipes e relatório Sem direcionamento.
13. Calendário limitado ao período de prazo e programação só de OS com prazo no mês atual.

---

## 9. Comandos

Executar dentro de `painel-os/`:
```bash
npm install            # uma vez
npm run build:css      # scss → css/main.css (obrigatório após mudar scss)
npm run watch:css      # recompila ao salvar
npm run dados          # planilha → data/ordens.js, sem modo de teste
npm run dados:teste    # idem, com o modo de teste
node --check js/app.js # confere a sintaxe
```
O extrator exige `pip install pandas openpyxl`. Após mudanças, recarregue o painel com **Cmd+Shift+R**.

---

## 10. Como testar

Não há testes automatizados. A conferência é manual:

1. `node --check` nos JS alterados e `npm run build:css` se mudou estilo.
2. Servir em uma porta própria: `python3 -m http.server 8791 --bind 127.0.0.1`. Cada porta tem armazenamento separado. **Nunca limpe `localStorage`/`IndexedDB` de um endereço que o usuário possa usar:** isso apaga os ajustes dele.
3. Abrir todas as telas afetadas e verificar o console.
4. **Conferir os números com a planilha** em pandas, de forma independente do código do painel. Lembre-se do modo de teste ao comparar.
5. Testar com e sem filtros, em OS e em Serviços, e o "Desfazer".
6. Testar também por `file://`, que é como o usuário abre. As verificações feitas até aqui foram pelo servidor local.

Valores de referência do ranking (base atual, sem filtros, só OS com turma), conferidos com a planilha:

| Período de execução | Turmas | OS |
|---|---|---|
| 14 a 20/12/2026 | 27 | 277 |
| Dezembro/2026 | 35 | 566 |
| 4º trimestre/2026 | 61 | 1.520 |
| 2026 | 130 | 8.386 |

---

## 11. Lista de conferência antes de entregar

- [ ] As regras da seção 1 continuam valendo.
- [ ] Filtros, período e medida são respeitados na função nova.
- [ ] Valores da planilha passam por `esc()`.
- [ ] Mudança de coluna feita no Python **e** em `importar.js`.
- [ ] Ajustes já salvos pelo usuário continuam funcionando.
- [ ] CSS recompilado e console sem erros.
- [ ] Números conferidos com a planilha.
- [ ] `README.md` e `Agent.md` atualizados.
