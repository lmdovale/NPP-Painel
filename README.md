# Painel de Ordens de Serviço — Neoenergia

Painel em HTML + SCSS + JavaScript puro (sem framework) para acompanhar e gerenciar as OS da aba **BASE_PCP_CARTEIRA** do `backlog_manut.xlsx`.

## Como abrir
Dê dois cliques em `index.html` (funciona direto no navegador, sem servidor).

## Funcionalidades
- **Visão geral**: abre sempre no **mês atual** filtrado pela coluna **Prazo**; atalhos (mês anterior/atual/próximo, trimestre, ano, tudo) ou intervalo De/Até. Ao clicar num KPI, a lista de ordens herda o período (chip removível). KPIs (total, executadas, pendentes, atrasadas, HH pendente), % de execução, execução agrupada por região / alimentador / turma / empresa / classificação / prioridade, tendência diária, pendentes por TIPO_DEFEITO e agenda.
- **Meta do período** (anel “da meta” no topo da Visão geral, em qualquer período — mês, trimestre, ano, tudo ou intervalo personalizado): meta até ontem = total do período ÷ dias do período × dias decorridos até ontem; % da meta = executados ÷ meta até ontem. Em *Tudo*, o período vai do menor ao maior prazo das ordens filtradas. Períodos já encerrados usam todos os dias; períodos futuros mostram “—”. Segue o alternador Ordens/Serviços e os filtros; passe o mouse no anel para ver a conta.
- **WhatsApp** (botão no topo da Visão geral): gera um relatório por escrito, já formatado, com os dados da Visão geral no período e filtros aplicados (OS e serviços). Modelos Completo e Resumido, seções à escolha e texto editável; copia para colar na conversa.
- **Atualizar base** (botão no topo da Visão geral): escolha um `.xlsx` (aba BASE_PCP_CARTEIRA) ou `.csv` com as mesmas colunas e o painel troca a base na hora, sem Python. A leitura é toda no navegador; nada é enviado para fora. Agendamentos e edições do painel são religados às mesmas OS; se o arquivo novo mudou o mesmo campo, vale o arquivo. Dá para voltar à base anterior na janela de resumo.
- **Contar por Ordens (OS) | Serviços (QTD)**: alternador no topo da Visão geral. Em *Serviços*, KPIs, anel, barras de agrupamento, tipos de defeito, agenda e tendência passam a somar a coluna **QTD** (quantos serviços cada OS contém) em vez de contar OS; cada KPI mostra a outra medida no rodapé. A tabela de ordens tem a coluna *Qtd · HH*. Atenção: a unidade de QTD varia por tipo (ex.: FAIXA em m², PODA em árvores) — filtre por tipo de defeito para somas homogêneas.
- **Serviços**: agrupa as ordens por serviço (coluna DEFEITO sem criticidade e quantidade, ex.: "ÁRVORE › PODA MT"): executadas × pendentes, atrasadas, OS distintas, QTD e HH pendentes/executados, criticidade das pendentes e % de execução. Respeita filtros e período. Clique num serviço para ver as OS dele; exporta CSV agregado.
- **Equipes**: ranking das turmas (TURMA_EXECUTORA) pelo que executaram na semana, mês, trimestre, ano ou intervalo De/Até, pela **DATA_EXEC**. Classifica por nº de OS, serviços (QTD) ou HH; pódio, tabela completa e, ao clicar, detalhes da turma (evolução, posição por período, defeitos, serviços, alimentadores, lista de OS). A mesma OS repetida em vários prazos conta uma vez. Exporta XLSX.
- **Sem direcionamento** (menu Ações): relatório XLSX/CSV das linhas com PRIORIDADE = SEM DIRECIONAMENTO e PLANO_QUALIDADE = SIM, respeitando todos os filtros aplicados, inclusive o período de prazo da tela. Na janela dá para trocar para "Todos os prazos".
- **Ordens**: abas Pendentes / Atrasadas / Executadas / Todas, ordenação, paginação, marcar como executada, editar, exportar CSV.
- **Calendário**: mostra só as OS com **prazo no período selecionado** (o mesmo seletor da Visão geral; as setas de mês trocam o período junto quando ele é um mês inteiro). Só OS pendentes com **prazo no mês atual** podem ser programadas. Tem mapa de calor mensal, painel do dia, criar OS no dia (botão **+**), editar, executar o dia todo e **arrastar para reprogramar** (com "Desfazer"). Painel lateral **OS para agendar**: lista as pendentes com prazo no mês atual (abas *Sem data*, *Atrasadas*, *Pendentes*), com busca; arraste uma OS até um dia para gravar a DATA_EXEC (programação). Respeita os filtros globais; pode ser recolhido.
- **Redistribuir mês** (botão no calendário): distribui as OS pendentes com prazo no mês atual entre a data inicial (padrão hoje) e o último dia do mês, equilibrando por nº de OS, HH ou serviços (QTD). **Agrupa por alimentador** (padrão): as OS do mesmo alimentador vão juntas para o mesmo dia — um alimentador só ocupa mais de um dia (seguidos) quando sozinho passa da capacidade diária, e reaproveita dias em que ele já tem OS programadas. Opções: agrupar por alimentador (sim/não), dias (seg–sex, seg–sáb, todos), feriados nacionais, e quais OS (sem programação válida ou todas). Mostra prévia por dia antes de aplicar e tem "Desfazer". Regra fixa: nenhuma OS fica depois do próprio prazo e uma OS com prazo no mês atual **nunca** pode ser programada no mês seguinte — vale também para arrastar e para o formulário.
- **Resetar** (ao lado de Redistribuir mês): devolve as OS filtradas, pendentes e com prazo no mês atual à data anterior. *Só a redistribuição* mantém as que mudaram de dia depois; *Todos os agendamentos do mês* volta tudo à data da planilha, inclusive o agendado à mão. Pede confirmação e tem "Desfazer".
- **Relatório PDF** (botão no calendário): baixa um PDF A4 paisagem do mês exibido com os filtros aplicados: resumo, calendário com os totais de cada dia e, opcionalmente, a lista de OS por dia. Dá para incluir todas as OS, só pendentes ou só executadas. Gerado no navegador (`js/relatorio.js`).
- Filtros globais com seleção múltipla (REGIAO, TIPO_DEFEITO, RECURSO, RECURSO_EXECUTOR, PRIORIDADE) + busca (`/`). Os filtros são **interligados**: cada campo só mostra as opções que existem com os demais filtros, busca e período aplicados. Atalho `N` = nova OS, `Esc` fecha.

## Dados
- `data/ordens.js` é gerado a partir da aba **BASE_PCP_CARTEIRA** (as demais abas não são usadas).
- `DATA_EXEC` é tratada como **data programada** quando a OS está PENDENTE e como **data de execução** quando está EXECUTADO.
- Cada linha da aba é um item da carteira (a mesma OS_CORRECAO pode aparecer em mais de um prazo/mês).
- A exportação CSV sai com as mesmas colunas da BASE_PCP_CARTEIRA (+ OBSERVACAO_PAINEL).
- Criações/edições/exclusões ficam salvas no **localStorage** do navegador (não alteram a planilha). Para descartá-las, limpe os dados do site no navegador.
- A base importada pelo painel fica no **IndexedDB** deste navegador e substitui `data/ordens.js` (código em `js/importar.js`). Se `data/ordens.js` for gerado depois, vale o mais recente, e os ajustes do painel são religados às mesmas OS.
- Alternativa pela linha de comando (vale para todos que abrirem a pasta):
  ```bash
  pip install pandas openpyxl
  npm run dados        # = python3 scripts/extrair_dados.py ../backlog_manut.xlsx
  ```

## Estilos
Fonte em `scss/` (variáveis da marca em `_variables.scss`). Compilar:
```bash
npm install
npm run build:css     # ou npm run watch:css
```
