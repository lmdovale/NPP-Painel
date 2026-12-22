# AGENTS.md: Painel de Ordens de Serviço (NPP)

**Antes de alterar qualquer coisa, leia o [`Agent.md`](Agent.md) inteiro.** Ele é a documentação completa: dados, regras de negócio, design, mapa do código, testes e pendências. Este arquivo traz só o essencial.

Painel em HTML + SCSS + JavaScript puro, sem backend, aberto com dois cliques em `index.html`. Os dados vêm da planilha `../backlog_manut.xlsx`. Responda ao usuário e escreva a interface em português do Brasil.

## Regras que não podem ser quebradas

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

## Cuidados

- O **modo de teste está ligado** em `data/ordens.js`. Não rode `npm run dados` sem o usuário pedir.
- Nunca apague `localStorage` ou `IndexedDB` de um endereço que o usuário use: os ajustes dele ficam lá.
- Mudou o mapeamento de colunas? Altere `scripts/extrair_dados.py` **e** `js/importar.js`.
- Mudou `DB` ou `state.f`? Chame `bump()` antes de `render()`.
- Não implemente as ideias listadas como não aprovadas no `Agent.md`.

## Comandos (dentro de `painel-os/`)

```bash
npm run build:css        # obrigatório após mudar scss/
node --check js/app.js   # confere a sintaxe
python3 -m http.server 8791 --bind 127.0.0.1   # servidor para testes
```

## Ao terminar

Confira os números com a planilha, veja se o console está sem erros e atualize `Agent.md` e `README.md`. Se mudar uma regra desta página, mude também no `Agent.md`.
