/* ==========================================================
   Painel de Ordens de Serviço — Neoenergia
   Vanilla JS, sem dependências. Dados base: data/ordens.js
   Alterações do usuário ficam salvas no localStorage do navegador.
   ========================================================== */
(() => {
  'use strict';

  // ---------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = new Intl.NumberFormat('pt-BR');
  const fmtN = (n) => nf.format(n);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const fmtD = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MONTHS_S = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const TODAY = iso(new Date());
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // Ícones (traço 2px, estilo consistente)
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    week: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 10h18M8 14h3M8 17h6"/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.5 10h7M8.5 13.5h4.5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M9.5 18h5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const hydrateIcons = (root = document) => $$('i[data-i]', root).forEach((el) => { el.outerHTML = icon(el.dataset.i); });

  // ---------------------------------------------------------
  // Dados + persistência
  // ---------------------------------------------------------
  // v2: base passou a ser exclusivamente a aba BASE_PCP_CARTEIRA
  const STORE_KEY = 'neo-painel-os-carteira-v2';
  const EDITABLE = ['os', 'classificacao', 'executor', 'regiao', 'alim', 'chave', 'placa', 'prioridade', 'desc', 'qtd',
    'icd', 'icdf', 'potdeslig', 'recurso', 'tipo', 'hh', 'prazo', 'prog', 'exec', 'status', 'sclick', 'vclick', 'contabpm',
    'empresa', 'plano', 'turma', 'ucs', 'classeucs', 'recreal', 'planoqual', 'escala', 'obs'];

  // Colunas da aba BASE_PCP_CARTEIRA (usadas na exportação, mesma ordem/nome da planilha)
  const SHEET_COLS = [
    ['RECURSO_EXECUTOR', 'executor'], ['CLASSIFICACAO', 'classificacao'], ['REGIAO', 'regiao'], ['ALIMENTADOR', 'alim'],
    ['CH_DIRECIONADORA', 'chave'], ['OS_CORRECAO', 'os'], ['PRIORIDADE', 'prioridade'], ['DEFEITO', 'desc'], ['QTD', 'qtd'],
    ['ICD', 'icd'], ['ICD_FORMAL', 'icdf'], ['POT_DESLIGAMENTO', 'potdeslig'], ['RECURSO', 'recurso'], ['TIPO_DEFEITO', 'tipo'],
    ['HH_ASSOC', 'hh'], ['PRAZO', 'prazo'], ['DATA_EXEC', '_dataExec'], ['STATUS', 'status'], ['STATUS_CLICK', 'sclick'],
    ['VALID_EXEC_CLICK', 'vclick'], ['CONTABILIZA_PM', 'contabpm'], ['EMPRESA', 'empresa'], ['NOME_PLANO', 'plano'],
    ['TURMA_EXECUTORA', 'turma'], ['UCS', 'ucs'], ['CLASE_UCS', 'classeucs'], ['RECURSO_REAL', 'recreal'],
    ['PLANO_QUALIDADE', 'planoqual'], ['ESCALA', 'escala'], ['PLACA', 'placa'], ['OBSERVACAO_PAINEL', 'obs'],
  ];
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const fmtQ = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const fmtH = (n) => (n >= 100 ? fmtN(Math.round(n)) : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })) + ' h';

  let overlay = { edits: {}, created: [], deleted: [], seq: 0, redist: {} }; // redist: id -> { de: data anterior, para: data atribuída }
  try { overlay = { ...overlay, ...JSON.parse(localStorage.getItem(STORE_KEY) || '{}') }; } catch { /* ignora */ }
  let holdPersist = false;
  const persist = () => {
    if (holdPersist) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(overlay)); }
    catch { toast('Não foi possível salvar', 'O armazenamento do navegador está cheio.', 'danger'); }
  };

  let DB = [];
  const byId = new Map();

  let BASE = window.OS_DATA; // base ativa: data/ordens.js ou arquivo importado pelo painel (IndexedDB)

  function loadData() {
    const src = BASE;
    if (!src) throw new Error('data/ordens.js não encontrado');
    const { campos, dic, cols, total } = src;
    const deleted = new Set(overlay.deleted);
    DB = []; byId.clear(); bump();
    for (let i = 0; i < total; i++) {
      const id = 'b' + i;
      if (deleted.has(id)) continue;
      const r = { id, user: false };
      for (const f of campos) r[f] = dic[cols[f][i]];
      const patch = overlay.edits[id];
      if (patch) { Object.assign(r, patch); r.edited = true; }
      DB.push(r);
    }
    for (const c of overlay.created) DB.push({ ...c, user: true });
    DB.forEach((r) => { derive(r); byId.set(r.id, r); });
    $('#fonteNome').textContent = `${src.fonte} · ${src.aba || 'BASE_PCP_CARTEIRA'}`;
    $('#fonteData').textContent = 'Importado em ' + fmtD(src.geradoEm.slice(0, 10)) + (src.teste ? ' · MODO TESTE: ' + src.teste : '');
  }

  // Os ajustes do painel são ligados à posição da linha. Ao trocar a base, cada um é religado à mesma OS
  // (OS + prazo + defeito + alimentador + placa + chave; linhas repetidas seguem a ordem do arquivo).
  // Só o que foi mudado no painel é reaplicado; se o arquivo novo também mudou o campo, vale o arquivo.
  function migrateOverlay(from, to, ov) {
    const at = (b, f, i) => b.dic[b.cols[f][i]] ?? '';
    const keys = (b) => {
      const seen = new Map();
      return Array.from({ length: b.total }, (_, i) => {
        const k = ['os', 'prazo', 'desc', 'alim', 'placa', 'chave'].map((f) => at(b, f, i)).join('\u0001');
        const n = seen.get(k) || 0; seen.set(k, n + 1);
        return k + '\u0001' + n;
      });
    };
    const oldKeys = keys(from), pos = new Map(keys(to).map((k, i) => [k, i]));
    const target = (id) => pos.get(oldKeys[+id.slice(1)]);
    const out = { ...ov, edits: {}, deleted: [], redist: {}, created: [] };
    const stats = { mantidos: 0, atualizados: 0, perdidos: 0 };
    for (const [id, e] of Object.entries(ov.edits)) {
      const i = +id.slice(1), j = target(id);
      const changed = EDITABLE.filter((f) => (e[f] ?? '') !== at(from, f, i));
      if (!changed.length) continue;
      if (j === undefined) { stats.perdidos++; continue; }
      const keep = changed.filter((f) => at(to, f, j) === at(from, f, i));
      if (!keep.length) { stats.atualizados++; continue; }
      out.edits['b' + j] = { ...Object.fromEntries(EDITABLE.map((f) => [f, at(to, f, j)])), ...Object.fromEntries(keep.map((f) => [f, e[f]])) };
      if (ov.redist[id] && keep.includes('prog')) out.redist['b' + j] = ov.redist[id];
      stats.mantidos++;
    }
    for (const id of ov.deleted) { const j = target(id); if (j !== undefined) out.deleted.push('b' + j); }
    // OS criada no painel que já veio no arquivo (ex.: CSV exportado daqui) não é duplicada
    const simple = (g) => ['os', 'prazo', 'desc', 'alim'].map(g).join('\u0001');
    const inBase = new Set(Array.from({ length: to.total }, (_, i) => simple((f) => at(to, f, i))));
    for (const c of ov.created) {
      if (inBase.has(simple((f) => c[f] ?? ''))) { stats.atualizados++; continue; }
      out.created.push(c);
      if (ov.redist[c.id]) out.redist[c.id] = ov.redist[c.id];
      stats.mantidos++;
    }
    out.base = to.geradoEm;
    return [out, stats];
  }

  // DEFEITO "ÁRVORE > PODA MT > ALTO(A) = 3" -> serviço "ÁRVORE > PODA MT", criticidade "ALTA"
  const CRIT = { ALT: 'ALTA', 'MÉDI': 'MÉDIA', MEDI: 'MÉDIA', BAIX: 'BAIXA' };
  function splitDefeito(d) {
    const parts = String(d || '').split('>').map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return ['Não informado', ''];
    const last = parts[parts.length - 1].replace(/\s*=\s*[\d.,]+\s*$/, '');
    const m = last.match(/^(ALT|MÉDI|MEDI|BAIX)[OA]?(\(A\))?$/i);
    let crit = '';
    if (m) { crit = CRIT[m[1].toUpperCase()] || ''; parts.pop(); } else parts[parts.length - 1] = last;
    return [parts.join(' > ') || 'Não informado', crit];
  }
  const derive = (r) => { [r.serv, r.crit] = splitDefeito(r.desc); };

  const isExec = (r) => r.status === 'EXECUTADO';
  const isLate = (r) => !isExec(r) && r.prazo && r.prazo < TODAY;
  const dayOf = (r) => (isExec(r) ? r.exec || r.prog : r.prog);
  const stateOf = (r) => (isExec(r) ? 'exec' : isLate(r) ? 'late' : 'pend');
  const hay = (r) => r._h || (r._h = [r.os, r.alim, r.chave, r.placa, r.desc, r.turma, r.regiao, r.tipo, r.empresa, r.plano, r.classificacao, r.obs].join(' ').toLowerCase());

  function saveRecord(data, id) {
    if (id && byId.has(id)) {
      const r = byId.get(id);
      Object.assign(r, data);
      delete r._h;
      derive(r);
      if (r.user) {
        const i = overlay.created.findIndex((c) => c.id === id);
        overlay.created[i] = strip(r);
      } else {
        overlay.edits[id] = pick(r);
        r.edited = true;
      }
      persist();
      bump();
      return r;
    }
    const r = { id: 'u' + Date.now().toString(36) + (overlay.seq++), user: true, ...blank(), ...data };
    derive(r);
    overlay.created.push(strip(r));
    DB.push(r);
    byId.set(r.id, r);
    persist();
    bump();
    return r;
  }

  function deleteRecord(id) {
    const r = byId.get(id);
    if (!r) return;
    if (r.user) overlay.created = overlay.created.filter((c) => c.id !== id);
    else { overlay.deleted.push(id); delete overlay.edits[id]; }
    DB.splice(DB.indexOf(r), 1);
    byId.delete(id);
    persist();
    bump();
  }

  const blank = () => Object.fromEntries(EDITABLE.map((f) => [f, '']));
  const pick = (r) => Object.fromEntries(EDITABLE.map((f) => [f, r[f]]));
  const strip = (r) => ({ id: r.id, ...pick(r) });

  // ---------------------------------------------------------
  // Estado + filtros
  // ---------------------------------------------------------
  const state = {
    view: 'dashboard',
    tab: 'PENDENTE',
    sort: { key: 'prog', dir: 1 },
    page: 1,
    pageSize: 50,
    cal: { y: +TODAY.slice(0, 4), m: +TODAY.slice(5, 7) - 1 },
    // filtros de coluna = seleção múltipla (arrays); serv = filtro vindo da tela Serviços
    f: { q: '', regiao: [], tipo: [], recurso: [], executor: [], prioridade: [], serv: '' },
    servSort: 'pend',
    servLimit: 60,
    groupBy: 'regiao',
    measure: 'os', // 'os' = conta ordens (linhas) | 'serv' = soma de serviços (coluna QTD)
    // Período (coluna PRAZO) da visão geral — sempre inicia no mês atual
    range: { preset: 'mes', from: '', to: '' },
    ordRange: false, // lista de ordens herdou o período da visão geral?
  };

  let version = 0;
  let cache = { v: -1, list: [] };
  const bump = () => { version++; };

  function filtered() {
    if (cache.v === version) return cache.list;
    const { q } = state.f;
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const active = FILTERS.filter((f) => state.f[f.key].length).map((f) => [f.key, new Set(state.f[f.key])]);
    const list = DB.filter((r) =>
      (!state.f.serv || r.serv === state.f.serv) &&
      active.every(([k, set]) => set.has(r[k])) &&
      (!terms.length || terms.every((t) => hay(r).includes(t))));
    cache = { v: version, list };
    return list;
  }

  // ---------------------------------------------------------
  // Período por prazo
  // ---------------------------------------------------------
  const lastDay = (y, m) => iso(new Date(y, m + 1, 0));
  const firstDay = (y, m) => iso(new Date(y, m, 1));

  function presetRange(p) {
    const d = parseISO(TODAY), y = d.getFullYear(), m = d.getMonth();
    switch (p) {
      case 'mes': return [firstDay(y, m), lastDay(y, m)];
      case 'mesAnt': return [firstDay(y, m - 1), lastDay(y, m - 1)];
      case 'proxMes': return [firstDay(y, m + 1), lastDay(y, m + 1)];
      case 'tri': { const q = Math.floor(m / 3) * 3; return [firstDay(y, q), lastDay(y, q + 2)]; }
      case 'ano': return [`${y}-01-01`, `${y}-12-31`];
      default: return ['', ''];
    }
  }

  function setRange(preset, from, to) {
    if (preset !== 'custom') [from, to] = presetRange(preset);
    if (from && to && from > to) [from, to] = [to, from];
    state.range = { preset, from: from || '', to: to || '' };
    syncCalToRange();
    syncRangeUI();
  }

  const inRange = (r) => {
    const { from, to } = state.range;
    if (!from && !to) return true;
    return !!r.prazo && (!from || r.prazo >= from) && (!to || r.prazo <= to);
  };
  // O mês exibido no calendário acompanha o período: se ficar fora dele, vai para hoje ou para o início do período
  function syncCalToRange() {
    const { from, to } = state.range, { y, m } = state.cal;
    if ((!from || lastDay(y, m) >= from) && (!to || firstDay(y, m) <= to)) return;
    const d = parseISO((!from || TODAY >= from) && (!to || TODAY <= to) ? TODAY : from || to);
    state.cal = { y: d.getFullYear(), m: d.getMonth() };
  }
  const rangeList = (list) => (state.range.from || state.range.to ? list.filter(inRange) : list);

  // Mês do período quando ele é exatamente um mês completo (ex.: 01/12 a 31/12)
  function monthOfRange() {
    const { from, to } = state.range;
    if (!from || !to || from.slice(8) !== '01' || from.slice(0, 7) !== to.slice(0, 7)) return null;
    const a = parseISO(from);
    return to === lastDay(a.getFullYear(), a.getMonth()) ? { y: a.getFullYear(), m: a.getMonth() } : null;
  }

  function rangeLabel(short) {
    const { preset, from, to } = state.range;
    if (!from && !to) return short ? 'Todo o período' : 'em todo o período';
    const a = parseISO(from || to), b = parseISO(to || from);
    const fullMonth = from && to && from.slice(8) === '01' && from.slice(0, 7) === to.slice(0, 7) && to === lastDay(b.getFullYear(), b.getMonth());
    if (fullMonth) return (short ? '' : 'em ') + `${MONTHS[a.getMonth()]} de ${a.getFullYear()}`;
    if (preset === 'ano') return (short ? '' : 'em ') + a.getFullYear();
    if (!from) return `até ${fmtD(to)}`;
    if (!to) return `a partir de ${fmtD(from)}`;
    return short ? `${fmtD(from)} – ${fmtD(to)}` : `entre ${fmtD(from)} e ${fmtD(to)}`;
  }

  function syncRangeUI() {
    const { preset, from, to } = state.range;
    $('#pFrom').value = from; $('#pTo').value = to;
    $('#pTo').min = from || ''; $('#pFrom').max = to || '';
    $$('#period [data-preset]').forEach((b) => b.classList.toggle('is-active', b.dataset.preset === preset));
  }

  // ---------------------------------------------------------
  // Filtros interligados (facetados): as opções de cada campo
  // consideram todos os OUTROS filtros ativos (+ busca, serviço e
  // período quando a tela usa período). Opções sem ordens somem.
  // ---------------------------------------------------------
  const viewUsesRange = () => ['dashboard', 'servicos', 'calendario'].includes(state.view) || (state.view === 'ordens' && state.ordRange);

  // Filtros globais = colunas da BASE_PCP_CARTEIRA (todos com seleção múltipla)
  const FILTERS = [
    { key: 'regiao', col: 'REGIAO', all: 'Todas as regiões', many: 'regiões', search: 'Buscar região…' },
    { key: 'tipo', col: 'TIPO_DEFEITO', all: 'Todos os defeitos', many: 'defeitos', search: 'Buscar defeito…' },
    { key: 'recurso', col: 'RECURSO', all: 'Todos os recursos', many: 'recursos', search: 'Buscar recurso…' },
    { key: 'executor', col: 'RECURSO_EXECUTOR', all: 'Todos os executores', many: 'executores', search: 'Buscar executor…' },
    { key: 'prioridade', col: 'PRIORIDADE', all: 'Todas as prioridades', many: 'prioridades', search: 'Buscar prioridade…' },
  ];
  const msEl = (key) => $(`.ms[data-key="${key}"]`);

  function facetCounts() {
    const keys = FILTERS.map((f) => f.key);
    const counts = {};
    keys.forEach((k) => (counts[k] = new Map()));
    const inc = (k, v) => { if (v) counts[k].set(v, (counts[k].get(v) || 0) + 1); };
    const terms = state.f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sets = keys.map((k) => [k, state.f[k].length ? new Set(state.f[k]) : null]);
    const useRange = viewUsesRange() && (state.range.from || state.range.to);
    for (const r of DB) {
      if (state.f.serv && r.serv !== state.f.serv) continue;
      if (useRange && !inRange(r)) continue;
      if (terms.length && !terms.every((t) => hay(r).includes(t))) continue;
      let fail = null, nf = 0;
      for (const [k, set] of sets) {
        if (set && !set.has(r[k])) { fail = k; if (++nf > 1) break; }
      }
      if (nf > 1) continue;
      if (nf === 0) keys.forEach((k) => inc(k, r[k]));
      else inc(fail, r[fail]); // reprova só no próprio campo: conta como opção disponível dele
    }
    return counts;
  }

  // Monta as opções; os valores já selecionados continuam visíveis mesmo com 0
  function facetOptions(counts, selected) {
    const m = new Map(counts);
    selected.forEach((v) => { if (v && !m.has(v)) m.set(v, 0); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }

  // ---------- Componente de seleção múltipla ----------
  function mountMultiSelects() {
    FILTERS.forEach((f) => {
      const el = msEl(f.key);
      el.innerHTML = `
        <button type="button" class="ms__btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Filtrar: ${esc(f.all)}" title="Coluna ${esc(f.col)} da planilha">
          <span class="ms__label">${esc(f.all)}</span>
        </button>
        <div class="ms__panel" role="listbox" aria-multiselectable="true">
          <div class="ms__col">Coluna <b>${esc(f.col)}</b></div>
          <input type="search" class="ms__search" placeholder="${esc(f.search)}" autocomplete="off">
          <div class="ms__actions"><button type="button" data-ms="all">Selecionar todas</button><button type="button" data-ms="none">Limpar</button></div>
          <div class="ms__list"></div>
        </div>`;
    });
  }

  function filterMsOpts(el, q) {
    q = (q || '').trim().toLowerCase();
    $$('.ms__opt', el).forEach((o) => (o.hidden = !!q && !o.textContent.toLowerCase().includes(q)));
  }

  function buildMs(f, counts) {
    const el = msEl(f.key);
    const sel = state.f[f.key];
    const opts = facetOptions(counts, sel);
    const list = $('.ms__list', el);
    const sig = JSON.stringify(opts) + '|' + sel.join('\u0001');
    if (list._sig !== sig) {
      list._sig = sig;
      const set = new Set(sel);
      list.innerHTML = opts.length ? opts.map(([v, n]) => `
      <label class="ms__opt ${n ? '' : 'is-zero'}">
        <input type="checkbox" value="${esc(v)}" ${set.has(v) ? 'checked' : ''}>
        <i class="ms__box">${icon('check')}</i>
        <span class="ms__name" title="${esc(v)}">${esc(v)}</span>
        <span class="ms__count">${fmtN(n)}</span>
      </label>`).join('') : `<div class="ms__empty">Nenhuma opção disponível com os filtros atuais</div>`;
      filterMsOpts(el, $('.ms__search', el).value);
    }
    syncMsLabel(f, opts.length);
  }

  function syncMsLabel(f, nOpts) {
    const el = msEl(f.key);
    const v = state.f[f.key];
    if (nOpts != null) el.dataset.n = nOpts;
    const n = +el.dataset.n || 0;
    $('.ms__label', el).textContent = !v.length
      ? `${f.all}${n ? ` · ${fmtN(n)}` : ''}`
      : v.length === 1 ? v[0] : `${v.length} ${f.many}`;
    el.title = v.length ? v.join(', ') : f.all;
    el.classList.toggle('is-set', v.length > 0);
    $$('.ms__list input', el).forEach((i) => (i.checked = v.includes(i.value)));
  }

  function buildFilters() {
    const counts = facetCounts();
    FILTERS.forEach((f) => buildMs(f, counts[f.key]));
  }

  function setMulti(key, list) {
    state.f[key] = list;
    syncMsLabel(FILTERS.find((f) => f.key === key));
    syncFilterUI();
    state.page = 1;
    bump();
    render();
    renderDrawer();
  }

  // Seleciona um único valor (usado pelos cliques nos gráficos); repetir o clique limpa
  function setFilter(key, value) {
    const def = FILTERS.find((f) => f.key === key);
    if (def) { state.f[key] = value ? [value] : []; syncMsLabel(def); }
    else { state.f.q = value; $('#q').value = value; } // agrupamentos sem filtro dedicado viram busca
    syncFilterUI();
    state.page = 1;
    bump();
    render();
  }
  const singleOf = (key) => (state.f[key].length === 1 ? state.f[key][0] : '');

  function syncFilterUI() {
    $('#servChip').hidden = !state.f.serv;
    $('#servChipLabel').textContent = 'Serviço: ' + state.f.serv;
    $('#servChip').title = state.f.serv;
    $('#btnLimpar').hidden = !Object.values(state.f).some((v) => (Array.isArray(v) ? v.length : v));
  }

  // ---------------------------------------------------------
  // Navegação
  // ---------------------------------------------------------
  const TITLES = {
    dashboard: ['Visão geral', 'Acompanhamento das ordens de serviço de manutenção'],
    ordens: ['Ordens de serviço', 'Gerencie, edite e conclua as ordens'],
    calendario: ['Calendário', 'Crie, agende e reprograme as ordens'],
    equipes: ['Equipes', 'Destaque das turmas pelo que executaram no período'],
    servicos: ['Serviços', 'Visão por serviço (DEFEITO): ordens, quantidades, HH e criticidade'],
  };

  function go(view, tab) {
    state.view = view;
    if (tab) { state.tab = tab; state.page = 1; }
    $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === 'view-' + view));
    $$('.nav__item[data-view]').forEach((n) => n.classList.toggle('is-active',
      n.dataset.view === view && (view !== 'ordens' || n.dataset.tab === state.tab)));
    const [t, s] = TITLES[view];
    $('#viewTitle').textContent = t;
    $('#viewSub').textContent = s;
    $('#app').classList.remove('is-mobile-open');
    $('.backdrop')?.remove();
    $('#content').scrollTop = 0;
    $('#period').hidden = !['dashboard', 'servicos', 'calendario'].includes(view);
    $('#btnBase').hidden = $('#btnZap').hidden = view !== 'dashboard';
    render();
  }

  function render() {
    buildFilters(); // mantém as opções dos filtros interligadas
    const list = filtered();
    updateBadges(list);
    if (state.view === 'dashboard') renderDashboard(rangeList(list));
    if (state.view === 'ordens') renderOrders(ordersList());
    if (state.view === 'calendario') { const l = rangeList(list); renderCalendar(l); renderSide(l); }
    if (state.view === 'servicos') renderServices(rangeList(list));
    if (state.view === 'equipes') renderTeams(list);
  }

  function updateBadges(list) {
    let e = 0, p = 0;
    list.forEach((r) => (isExec(r) ? e++ : p++));
    $('#badgePend').textContent = fmtCompact(p);
    $('#badgeExec').textContent = fmtCompact(e);
  }
  const fmtCompact = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : fmtN(n));

  // ---------------------------------------------------------
  // Animação numérica
  // ---------------------------------------------------------
  function countUp(el, to, { suffix = '', dur = 1100 } = {}) {
    const from = +(el.dataset.v || 0);
    el.dataset.v = to;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmtN(Math.round(from + (to - from) * e)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------
  // Tooltip
  // ---------------------------------------------------------
  const tip = $('#tip');
  function showTip(x, y, html) { tip.innerHTML = html; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('is-on'); }
  function hideTip() { tip.classList.remove('is-on'); }
  const tipRow = (color, label, val) => `<div class="row"><i style="background:${color}"></i>${esc(label)}<b>${val}</b></div>`;

  // ---------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------
  // Medida da visão geral: ordens (OS) ou serviços (soma de QTD)
  const isServ = () => state.measure === 'serv';
  const weight = (r) => (isServ() ? num(r.qtd) : 1);
  const fmtV = (v) => (isServ() ? fmtQ(v) : fmtN(v));
  const UNIT = {
    os: { one: 'ordem', many: 'ordens', total: 'Total de ordens', exec: 'Executadas', pend: 'Pendentes', late: 'Atrasadas', done: 'executadas' },
    serv: { one: 'serviço', many: 'serviços', total: 'Total de serviços', exec: 'Executados', pend: 'Pendentes', late: 'Atrasados', done: 'executados' },
  };
  const unit = () => UNIT[state.measure];

  // Meta do período (mês, trimestre, ano, tudo ou intervalo personalizado):
  // meta até ontem = total ÷ dias do período × dias decorridos até ontem; % meta = executado ÷ meta até ontem
  // "Tudo" usa do menor ao maior prazo das ordens filtradas.
  function metaInfo(list, total, exec) {
    let { from, to } = state.range;
    if (!from || !to) {
      let mn = '', mx = '';
      for (const r of list) { if (!r.prazo) continue; if (!mn || r.prazo < mn) mn = r.prazo; if (!mx || r.prazo > mx) mx = r.prazo; }
      from = from || mn; to = to || mx;
    }
    if (!from || !to || from > to) return null;
    const dayDiff = (x, y) => Math.round((parseISO(y) - parseISO(x)) / 864e5);
    const yest = addDays(TODAY, -1);
    const dim = dayDiff(from, to) + 1;
    const dias = yest < from ? 0 : yest >= to ? dim : dayDiff(from, yest) + 1;
    const meta = (total / dim) * dias;
    const txt = dias === dim ? 'Meta do período'
      : dias ? (monthOfRange() ? `Meta até dia ${dias}` : `Meta até ${fmtD(yest).slice(0, 5)}`)
      : from > TODAY ? 'Período ainda não iniciado' : `Meta a partir de ${fmtD(addDays(from, 1)).slice(0, 5)}`;
    return { from, to, dim, dias, txt, meta: Math.round(meta * 10) / 10, pct: meta > 0 ? Math.round((exec / meta) * 1000) / 10 : null };
  }

  function renderDashboard(list) {
    const U = unit();
    let exec = 0, pend = 0, late = 0, week = 0, todayN = 0, hhPend = 0, hhExec = 0, hhLate = 0;
    let cE = 0, cP = 0, cL = 0, qE = 0, qP = 0, qL = 0; // ordens e serviços, sempre calculados
    const G = GROUPS[state.groupBy];
    const in7 = addDays(TODAY, 7);
    const byUtd = new Map();
    const byTipo = new Map();
    const execByDay = new Map();
    const upcoming = new Map();

    for (const r of list) {
      const u = r.regiao || 'Sem região';
      const gk = r[state.groupBy] || 'Não informado';
      if (!byUtd.has(gk)) byUtd.set(gk, { e: 0, p: 0, h: 0, oe: 0, op: 0 });
      const hh = num(r.hh), q = num(r.qtd), w = weight(r);
      const gb = byUtd.get(gk);
      if (isExec(r)) {
        exec += w; cE++; qE += q; hhExec += hh; gb.e += w; gb.oe++;
        if (r.exec) execByDay.set(r.exec, (execByDay.get(r.exec) || 0) + w);
      } else {
        pend += w; cP++; qP += q; hhPend += hh; gb.p += w; gb.op++; gb.h += hh;
        if (isLate(r)) { late += w; cL++; qL += q; hhLate += hh; }
        const t = r.tipo || 'Não informado';
        byTipo.set(t, (byTipo.get(t) || 0) + w);
        if (r.prog) {
          if (r.prog >= TODAY && r.prog <= in7) week += w;
          if (r.prog === TODAY) todayN += w;
          if (!upcoming.has(r.prog)) upcoming.set(r.prog, { n: 0, tipos: new Map(), utds: new Set() });
          const g = upcoming.get(r.prog);
          g.n += w; g.utds.add(u); g.tipos.set(t, (g.tipos.get(t) || 0) + w);
        }
      }
    }
    const total = exec + pend;
    const pct = total ? Math.round((exec / total) * 1000) / 10 : 0;

    // Hero
    const d = parseISO(TODAY);
    $('#heroHoje').textContent = `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
    const ord = total === 1 ? U.one : U.many;
    const cT = cE + cP, qT = qE + qP;
    $('#heroTitle').textContent = `${fmtV(total)} ${ord} com prazo ${rangeLabel()}`;
    $('#periodInfo').innerHTML = `<b>${fmtN(cT)}</b> ${cT === 1 ? 'ordem' : 'ordens'} · <b>${fmtQ(qT)}</b> serviços · ${esc(rangeLabel(true))}`;
    $('#heroText').textContent = isServ()
      ? `${fmtQ(qT)} serviços (QTD) em ${fmtN(cT)} ordens. ${late ? `${fmtQ(qL)} serviços pendentes com prazo vencido.` : 'Nenhum serviço atrasado.'} ${fmtH(hhPend)} de HH pendente.`
      : late
        ? `${fmtN(late)} ordens pendentes estão com o prazo vencido (${fmtH(hhLate)} de HH). ${fmtN(week)} programadas para os próximos 7 dias.`
        : `Nenhuma ordem atrasada. ${fmtH(hhPend)} de HH pendente e ${fmtN(week)} ordens programadas para os próximos 7 dias.`;
    $$('#measure [data-m]').forEach((b) => b.classList.toggle('is-active', b.dataset.m === state.measure));
    const C = 2 * Math.PI * 66;
    requestAnimationFrame(() => { $('#ringBar').style.strokeDashoffset = C * (1 - pct / 100); });
    $('#ringPct').textContent = pct.toLocaleString('pt-BR') + '%';
    $('#heroLegend').innerHTML = `
      <div><i style="background:#C3E08E"></i><span><b>${fmtV(exec)}</b><small>${U.exec}</small></span></div>
      <div><i style="background:rgba(255,255,255,.25)"></i><span><b>${fmtV(pend)}</b><small>${U.pend}</small></span></div>`;

    const metaEl = $('#heroMeta');
    const M = metaInfo(list, total, exec);
    metaEl.hidden = !M;
    if (M) {
      metaEl.classList.toggle('is-ok', M.pct != null && M.pct >= 100);
      requestAnimationFrame(() => { $('#metaBar').style.strokeDashoffset = C * (1 - Math.min(M.pct || 0, 100) / 100); });
      $('#metaPct').textContent = M.pct == null ? '—' : M.pct.toLocaleString('pt-BR') + '%';
      const m1 = fmtQ(M.meta);
      metaEl.title = `Período ${fmtD(M.from)} a ${fmtD(M.to)} (${fmtN(M.dim)} dias)\nMeta = ${fmtV(total)} ÷ ${fmtN(M.dim)} dias × ${fmtN(M.dias)} dia(s) decorrido(s) = ${m1}\n% da meta = ${fmtV(exec)} executados ÷ ${m1}`;
      $('#metaLegend').innerHTML = `
        <div><i style="background:#FFD36B"></i><span><b>${M.dias ? m1 : '—'}</b><small>${M.txt}</small></span></div>
        <div><i style="background:#C3E08E"></i><span><b>${fmtV(exec)}</b><small>${U.exec}</small></span></div>`;
    }

    // KPIs
    const kpis = [
      { k: 'total', cls: '', ic: isServ() ? 'tool' : 'file', label: U.total, v: total,
        foot: isServ() ? `em ${fmtN(cT)} ordens` : `${fmtQ(qT)} serviços (QTD)`, go: ['ordens', 'TODAS'] },
      { k: 'exec', cls: 'kpi--exec', ic: 'checkCircle', label: U.exec, v: exec,
        foot: `${pct.toLocaleString('pt-BR')}% · ${isServ() ? `${fmtN(cE)} ordens` : `${fmtQ(qE)} serviços`}`, go: ['ordens', 'EXECUTADO'] },
      { k: 'pend', cls: 'kpi--pend', ic: 'clock', label: U.pend, v: pend,
        foot: `${(total ? Math.round((pend / total) * 1000) / 10 : 0).toLocaleString('pt-BR')}% · ${isServ() ? `${fmtN(cP)} ordens` : `${fmtQ(qP)} serviços`}`, go: ['ordens', 'PENDENTE'] },
      { k: 'late', cls: 'kpi--late', ic: 'alert', label: U.late, v: late,
        foot: `Prazo vencido · ${isServ() ? `${fmtN(cL)} ordens` : `${fmtQ(qL)} serviços`}`, go: ['ordens', 'ATRASADA'] },
      { k: 'hh', cls: 'kpi--week', ic: 'clock', label: 'HH pendente', v: Math.round(hhPend), suffix: ' h', foot: `${fmtH(hhExec)} executadas`, go: ['ordens', 'PENDENTE'] },
    ];
    const box = $('#kpis');
    if (!box.children.length) {
      box.innerHTML = kpis.map((k) => `
        <div class="kpi ${k.cls}" tabindex="0" role="button" data-k="${k.k}">
          <div class="kpi__icon">${icon(k.ic)}</div>
          <div class="kpi__label">${k.label}</div>
          <div class="kpi__value">0</div>
          <div class="kpi__foot"></div>
        </div>`).join('');
    }
    kpis.forEach((k) => {
      const el = box.querySelector(`[data-k="${k.k}"]`);
      countUp(el.querySelector('.kpi__value'), k.v, { suffix: k.suffix || '' });
      el.querySelector('.kpi__label').textContent = k.label;
      el.querySelector('.kpi__icon').innerHTML = icon(k.ic);
      el.querySelector('.kpi__foot').textContent = k.foot;
      const open = () => { if (k.go[0] === 'ordens') state.ordRange = true; go(...k.go); };
      el.onclick = open;
      el.onkeydown = (e) => { if (e.key === 'Enter') open(); };
    });

    // Barras por agrupamento (região, alimentador, turma, empresa…)
    $('#groupTitle').textContent = `${isServ() ? 'Serviços' : 'Execução'} por ${G.label.toLowerCase()}`;
    $('#groupSub').textContent = `${U.exec} × ${U.pend.toLowerCase()}${isServ() ? ' (soma de QTD)' : ''} — top 10, clique para filtrar`;
    $('#groupLegend').innerHTML = `<span><i style="background:#00843D"></i>${U.exec}</span><span><i style="background:#E0A21A"></i>${U.pend}</span>`;
    $$('#groupBy [data-g]').forEach((b) => b.classList.toggle('is-active', b.dataset.g === state.groupBy));
    const NI = 'Não informado';
    const utds = [...byUtd.entries()].map(([n, v]) => ({ n, ...v, t: v.e + v.p }))
      .sort((a, b) => (a.n === NI) - (b.n === NI) || b.t - a.t).slice(0, 10);
    const max = Math.max(1, ...utds.map((u) => u.t));
    $('#chartUtd').innerHTML = utds.length ? utds.map((u, i) => `
      <div class="hbars__row" data-utd="${esc(u.n)}">
        <span class="hbars__name" title="${esc(u.n)}">${esc(u.n)}</span>
        <div class="hbars__track" style="width:${(u.t / max) * 100}%">
          ${u.e ? `<span class="hbars__seg hbars__seg--exec" style="flex:${u.e};animation-delay:${i * 50}ms"></span>` : ''}
          ${u.p ? `<span class="hbars__seg hbars__seg--pend" style="flex:${u.p};animation-delay:${i * 50 + 120}ms"></span>` : ''}
        </div>
        <span class="hbars__val">${fmtV(u.t)}</span>
      </div>`).join('') : emptyHTML('Sem dados para os filtros');
    $$('#chartUtd .hbars__row').forEach((row) => {
      const u = utds.find((x) => x.n === row.dataset.utd);
      row.onmousemove = (e) => showTip(e.clientX, e.clientY, `<strong>${esc(u.n)}</strong>${tipRow('#00843D', U.exec, fmtV(u.e))}${tipRow('#E0A21A', U.pend, fmtV(u.p))}${isServ() ? tipRow('transparent', 'Ordens', `${fmtN(u.oe)} exec. · ${fmtN(u.op)} pend.`) : ''}${tipRow('transparent', 'HH pendente', fmtH(u.h))}${tipRow('transparent', 'Execução', (u.t ? Math.round((u.e / u.t) * 100) : 0) + '%')}`);
      row.onmouseleave = hideTip;
      row.onclick = () => {
        hideTip();
        if (u.n === 'Não informado') return;
        const cur = FILTERS.some((f) => f.key === state.groupBy) ? singleOf(state.groupBy) : state.f.q;
        setFilter(state.groupBy, cur === u.n ? '' : u.n);
      };
    });

    // Próximos agendamentos
    // Próximas datas; se não houver, mostra as programações vencidas mais recentes (ainda pendentes)
    const allDays = [...upcoming.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    let up = allDays.filter(([d]) => d >= TODAY).slice(0, 12);
    const overdue = !up.length;
    if (overdue) up = allDays.filter(([d]) => d < TODAY).reverse().slice(0, 12);
    $('#agendaTitle').textContent = overdue ? 'Programações vencidas' : 'Próximos agendamentos';
    $('#agendaSub').textContent = overdue
      ? 'Nenhuma pendente programada a partir de hoje — datas recentes ainda não executadas'
      : 'Pendentes programadas a partir de hoje';
    $('#agenda').classList.toggle('is-overdue', overdue);
    $('#agenda').innerHTML = up.length ? up.map(([day, g]) => {
      const dd = parseISO(day);
      const topT = [...g.tipos.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]).join(' · ');
      return `<div class="agenda__item" data-day="${day}">
        <div class="agenda__date"><b>${pad(dd.getDate())}</b><small>${MONTHS_S[dd.getMonth()]}</small></div>
        <div class="agenda__main"><strong>${day === TODAY ? 'Hoje · ' : ''}${cap(WEEKDAYS[dd.getDay()])}</strong><small>${esc(topT)} · ${g.utds.size} ${g.utds.size > 1 ? 'regiões' : 'região'}</small></div>
        <span class="agenda__count">${fmtV(g.n)}</span>
      </div>`;
    }).join('') : emptyHTML('Nenhuma ordem programada', 'Use o calendário para agendar novas ordens.');
    $$('#agenda .agenda__item').forEach((el) => (el.onclick = () => {
      const d2 = parseISO(el.dataset.day);
      state.cal = { y: d2.getFullYear(), m: d2.getMonth() };
      go('calendario');
      openDay(el.dataset.day);
    }));

    renderTrend(execByDay);

    // Pendentes por tipo
    const tipos = [...byTipo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
    const tmax = Math.max(1, ...tipos.map((t) => t[1]));
    $('#chartTipo').innerHTML = tipos.length ? tipos.map(([t, n], i) => `
      <div class="tbars__row" title="Filtrar por ${esc(t)}" style="cursor:pointer" data-t="${esc(t)}">
        <div class="tbars__top"><span>${esc(t)}</span><b>${fmtV(n)}</b></div>
        <div class="tbars__track"><div class="tbars__fill" style="width:${(n / tmax) * 100}%;animation-delay:${i * 70}ms"></div></div>
      </div>`).join('') : emptyHTML('Nenhuma pendência', 'Tudo executado por aqui.');
    $$('#chartTipo .tbars__row').forEach((el) => (el.onclick = () => setFilter('tipo', singleOf('tipo') === el.dataset.t ? '' : el.dataset.t)));
  }

  const GROUPS = {
    regiao: { label: 'Região' },
    alim: { label: 'Alimentador' },
    turma: { label: 'Turma executora' },
    empresa: { label: 'Empresa' },
    classificacao: { label: 'Classificação' },
    prioridade: { label: 'Prioridade' },
  };

  function renderTrend(execByDay) {
    const N = 45;
    const days = [];
    for (let i = N - 1; i >= 0; i--) { const k = addDays(TODAY, -i); days.push({ k, v: execByDay.get(k) || 0 }); }
    const sum = days.reduce((a, d) => a + d.v, 0);
    $('#trendTotal').textContent = `${fmtV(sum)} ${unit().done}`;
    $('#trendTitle').textContent = isServ() ? 'Serviços executados por dia' : 'Ordens executadas por dia';

    const box = $('#chartTrend');
    const W = Math.max(320, box.clientWidth || 700), H = 260, P = { l: 40, r: 12, t: 12, b: 26 };
    const vmax = Math.max(4, ...days.map((d) => d.v));
    const nice = Math.ceil(vmax / 4) * 4 || 4;
    const x = (i) => P.l + (i / (N - 1)) * (W - P.l - P.r);
    const y = (v) => P.t + (1 - v / nice) * (H - P.t - P.b);
    const pts = days.map((d, i) => [x(i), y(d.v)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = `${line} L${x(N - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
    const grid = [0, 1, 2, 3, 4].map((i) => {
      const v = (nice / 4) * i;
      return `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text x="${P.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmtCompact(Math.round(v))}</text>`;
    }).join('');
    const xl = days.map((d, i) => (i % 7 === 0 || i === N - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${d.k.slice(8)}/${d.k.slice(5, 7)}</text>` : '').join('');
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ordens executadas por dia nos últimos ${N} dias">
      <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00A443" stop-opacity=".28"/><stop offset="1" stop-color="#00A443" stop-opacity="0"/></linearGradient></defs>
      <g class="grid axis">${grid}</g><g class="axis">${xl}</g>
      <path class="area" d="${area}"/>
      <path class="line" d="${line}" style="stroke-dasharray:${len};stroke-dashoffset:${len}"/>
      <line class="cross" y1="${P.t}" y2="${H - P.b}"/>
      <circle class="dot" r="5"/>
      <rect x="${P.l}" y="0" width="${W - P.l - P.r}" height="${H}" fill="transparent" class="hit"/>
    </svg>`;
    const svg = box.querySelector('svg');
    const hit = svg.querySelector('.hit');
    hit.onmousemove = (e) => {
      const r = svg.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(N - 1, Math.round(((mx - P.l) / (W - P.l - P.r)) * (N - 1))));
      const [px, py] = pts[i];
      svg.querySelector('.cross').setAttribute('x1', px); svg.querySelector('.cross').setAttribute('x2', px);
      svg.querySelector('.dot').setAttribute('cx', px); svg.querySelector('.dot').setAttribute('cy', py);
      box.classList.add('is-hover');
      const d = parseISO(days[i].k);
      showTip(r.left + (px / W) * r.width, r.top + (py / H) * r.height,
        `<strong>${cap(WEEKDAYS[d.getDay()])}, ${fmtD(days[i].k)}</strong>${tipRow('#00843D', unit().exec, fmtV(days[i].v))}`);
    };
    hit.onmouseleave = () => { box.classList.remove('is-hover'); hideTip(); };
  }

  const emptyHTML = (t, s = '') => `<div class="empty">${icon('inbox')}<strong>${esc(t)}</strong>${s ? `<span>${esc(s)}</span>` : ''}</div>`;

  // ---------------------------------------------------------
  // Tabela de ordens
  // ---------------------------------------------------------
  function tabList(list) {
    switch (state.tab) {
      case 'PENDENTE': return list.filter((r) => !isExec(r));
      case 'EXECUTADO': return list.filter(isExec);
      case 'ATRASADA': return list.filter(isLate);
      default: return list;
    }
  }

  function sorted(rows) {
    const { key, dir } = state.sort;
    const NUMERIC = new Set(['hh', 'qtd', 'icd', 'ucs']);
    const val = NUMERIC.has(key) ? (r) => num(r[key]) : (r) => (key === 'prog' ? dayOf(r) : r[key]) || '';
    return rows.slice().sort((a, b) => {
      const va = val(a), vb = val(b);
      if (!va && vb) return 1;
      if (va && !vb) return -1;
      return va < vb ? -dir : va > vb ? dir : 0;
    });
  }

  function renderOrders(list) {
    let e = 0, p = 0, l = 0;
    list.forEach((r) => { if (isExec(r)) e++; else { p++; if (isLate(r)) l++; } });
    $('#cPend').textContent = fmtN(p); $('#cExec').textContent = fmtN(e); $('#cLate').textContent = fmtN(l); $('#cAll').textContent = fmtN(list.length);

    $$('#tabs .segmented__btn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === state.tab));
    movePill();
    const chip = $('#ordRange');
    chip.hidden = !(state.ordRange && (state.range.from || state.range.to));

    $('#ordRangeLabel').textContent = 'Prazo: ' + rangeLabel(true);

    $$('.table th[data-sort]').forEach((th) => {
      th.classList.toggle('is-sorted', th.dataset.sort === state.sort.key);
      th.classList.toggle('is-desc', th.dataset.sort === state.sort.key && state.sort.dir < 0);
    });

    const rows = sorted(tabList(list));
    const pages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(state.page, pages);
    const slice = rows.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    $('#tbody').innerHTML = slice.length ? slice.map(rowHTML).join('')
      : `<tr><td colspan="10">${emptyHTML('Nenhuma ordem encontrada', 'Ajuste os filtros ou a busca.')}</td></tr>`;

    // Paginação
    const from = rows.length ? (state.page - 1) * state.pageSize + 1 : 0;
    const to = Math.min(rows.length, state.page * state.pageSize);
    const btns = [];
    const add = (n, label = n) => btns.push(`<button class="pager__page ${n === state.page ? 'is-active' : ''}" data-p="${n}">${label}</button>`);
    btns.push(`<button class="pager__page" data-p="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''} aria-label="Anterior">‹</button>`);
    const win = [1, state.page - 1, state.page, state.page + 1, pages].filter((n, i, a) => n >= 1 && n <= pages && a.indexOf(n) === i).sort((a, b) => a - b);
    win.forEach((n, i) => { if (i && n - win[i - 1] > 1) btns.push('<span>…</span>'); add(n); });
    btns.push(`<button class="pager__page" data-p="${state.page + 1}" ${state.page === pages ? 'disabled' : ''} aria-label="Próxima">›</button>`);
    $('#pager').innerHTML = `<span>Mostrando <b>${fmtN(from)}–${fmtN(to)}</b> de <b>${fmtN(rows.length)}</b> ordens</span><div class="pager__btns">${btns.join('')}</div>`;
  }

  const execTag = (o) => {
    const cls = { EPS: 'eps', PROPRIO: 'proprio', PRONTIDAO: 'prontidao' }[o] || '';
    const label = { PROPRIO: 'PRÓPRIO', PRONTIDAO: 'PRONTIDÃO' }[o] || o || '—';
    return `<span class="tag tag--${cls}">${esc(label)}</span>`;
  };
  const statusBadge = (r) => {
    const s = stateOf(r);
    return `<span class="badge badge--${s}">${s === 'exec' ? 'Executada' : s === 'late' ? 'Atrasada' : 'Pendente'}</span>`;
  };

  function rowHTML(r) {
    const late = isLate(r);
    return `<tr data-id="${r.id}">
      <td><span class="os-num mono">${esc(r.os)}</span>${r.user ? ' <span class="tag tag--user">nova</span>' : r.edited ? ' <span class="tag tag--user">editada</span>' : ''}<span class="sub mono">${esc([r.chave, r.placa].filter(Boolean).join(' · ') || '—')}</span></td>
      <td>${esc(r.regiao)}<span class="sub mono">${esc(r.alim)}</span></td>
      <td class="col-desc" title="${esc(r.desc)}">${esc(r.tipo || '—')}<span class="sub">${esc(r.desc)}</span></td>
      <td>${esc(r.prioridade || '—')}<span class="sub">${esc(r.plano)}</span></td>
      <td>${esc(r.recurso || '—')} ${execTag(r.executor)}<span class="sub mono">${esc(r.turma || r.classificacao)}</span></td>
      <td class="num">${r.qtd ? esc(fmtQ(num(r.qtd))) : '—'}<span class="sub">${r.hh ? esc(num(r.hh).toLocaleString('pt-BR')) + ' h' : '—'}</span></td>
      <td>${fmtD(dayOf(r))}${isExec(r) ? '<span class="sub">execução</span>' : ''}</td>
      <td class="${late ? 'is-late-date' : ''}">${fmtD(r.prazo)}</td>
      <td>${statusBadge(r)}</td>
      <td class="col-actions">
        ${!isExec(r) ? `<button class="icon-btn icon-btn--done" data-act="done" title="Marcar como executada" aria-label="Marcar como executada">${icon('check')}</button>` : ''}
        <button class="icon-btn" data-act="edit" title="Editar" aria-label="Editar">${icon('edit')}</button>
      </td>
    </tr>`;
  }

  // lista da tela de ordens: filtros globais + período herdado da Visão geral
  const ordersList = () => (state.ordRange ? rangeList(filtered()) : filtered());

  function movePill() {
    const act = $('#tabs .segmented__btn.is-active');
    const pill = $('#tabs .segmented__pill');
    if (!act || !act.offsetWidth) return;
    pill.style.width = act.offsetWidth + 'px';
    pill.style.transform = `translateX(${act.offsetLeft}px)`;
  }

  // ---------------------------------------------------------
  // Calendário
  // ---------------------------------------------------------
  function dayIndex(list) {
    const idx = new Map();
    for (const r of list) {
      const k = dayOf(r);
      if (!k) continue;
      if (!idx.has(k)) idx.set(k, { exec: 0, pend: 0, late: 0, items: [] });
      const g = idx.get(k);
      g[stateOf(r)]++;
      g.items.push(r);
    }
    return idx;
  }

  // OS do calendário: filtros globais + prazo dentro do período selecionado
  const calList = () => rangeList(filtered());

  function renderCalInfo(list) {
    const { y, m } = state.cal, a = firstDay(y, m), b = lastDay(y, m);
    let mes = 0, sem = 0;
    list.forEach((r) => { const k = dayOf(r); if (!k) sem++; else if (k >= a && k <= b) mes++; });
    const fora = list.length - mes - sem;
    $('#periodInfo').innerHTML = `<b>${fmtN(list.length)}</b> OS com prazo no período · <b>${fmtN(mes)}</b> em ${MONTHS[m]}`
      + (fora ? ` · <b>${fmtN(fora)}</b> em outros meses` : '') + (sem ? ` · <b>${fmtN(sem)}</b> sem data` : '');
    const { from, to } = state.range;
    const ok = (!from || from <= CUR_TO) && (!to || to >= CUR_FROM);
    ['#btnRedistribuir', '#btnResetRedist'].forEach((s) => {
      const el = $(s);
      el.dataset.tt = el.dataset.tt || el.title;
      el.disabled = !ok;
      el.title = ok ? el.dataset.tt : `Só para OS com prazo em ${MES_ATUAL}. Selecione o mês atual no período.`;
    });
  }

  function renderCalendar(list) {
    const { y, m } = state.cal;
    renderCalInfo(list);
    $('#calMonth').innerHTML = `<span>${cap(MONTHS[m])} de ${y}</span>`;
    const idx = dayIndex(list);
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - first.getDay());
    const weeks = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7);
    const cells = [];
    let max = 1;
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = iso(d);
      const g = idx.get(k);
      if (g && d.getMonth() === m) max = Math.max(max, g.items.length);
      cells.push({ d, k, g });
    }
    $('#calGrid').innerHTML = cells.map(({ d, k, g }, i) => {
      const out = d.getMonth() !== m;
      const n = g ? g.items.length : 0;
      const heat = out || !n ? 0 : Math.max(0.15, n / max);
      const items = g ? g.items.slice().sort((a, b) => order(a) - order(b)).slice(0, 3) : [];
      return `<div class="day ${out ? 'is-out' : ''} ${k === TODAY ? 'is-today' : ''} ${d.getDay() % 6 === 0 ? 'is-weekend' : ''} ${k === openDayKey ? 'is-selected' : ''}"
          data-day="${k}" tabindex="0" role="button" aria-label="${d.getDate()} de ${MONTHS[d.getMonth()]}: ${n} ordens"
          style="--heat:${heat.toFixed(2)};animation-delay:${i * 12}ms">
        <div class="day__top">
          <span class="day__num">${d.getDate()}</span>
          ${diaNoMesAtual(k) ? `<button class="day__add" data-add="${k}" title="Agendar OS em ${fmtD(k)}" aria-label="Agendar ordem neste dia">${icon('plus')}</button>` : ''}
        </div>
        ${g ? `<div class="day__stats">
          ${g.exec ? `<span class="day__stat day__stat--exec" title="Executadas">${fmtCompact(g.exec)}</span>` : ''}
          ${g.pend ? `<span class="day__stat day__stat--pend" title="Pendentes">${fmtCompact(g.pend)}</span>` : ''}
          ${g.late ? `<span class="day__stat day__stat--late" title="Atrasadas">${fmtCompact(g.late)}</span>` : ''}
        </div>
        <div class="day__items">${items.map(chipHTML).join('')}${n > 3 ? `<span class="day__more">+${fmtN(n - 3)} ordens</span>` : ''}</div>` : ''}
      </div>`;
    }).join('');
  }
  const order = (r) => ({ late: 0, pend: 1, exec: 2 }[stateOf(r)]);
  const chipHTML = (r) => `<div class="chip chip--${stateOf(r)}" draggable="true" data-id="${r.id}" title="${esc(r.os)} — ${esc(r.desc || r.tipo)}"><span>${esc(r.os)}</span></div>`;

  // Painel lateral: OS pendentes, com prazo no mês atual, para arrastar até um dia do calendário
  const side = { tab: 'semprog', q: '', limit: 60, collapsed: false };
  function sideItems(list) {
    const q = side.q.trim().toLowerCase();
    return list.filter((r) => {
      if (!podeProgramar(r)) return false;
      if (side.tab === 'semprog' && r.prog) return false;
      if (side.tab === 'late' && !isLate(r)) return false;
      if (q && !`${r.os} ${r.alim} ${r.tipo} ${r.desc} ${r.regiao} ${r.turma} ${r.chave}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (a.prazo || '9').localeCompare(b.prazo || '9') || String(a.os).localeCompare(String(b.os)));
  }
  function renderSide(list) {
    const el = $('#calSide');
    if (!el) return;
    $('#calLayout').classList.toggle('is-collapsed', side.collapsed);
    $$('#sideTabs [data-side]').forEach((b) => b.classList.toggle('is-active', b.dataset.side === side.tab));
    const items = sideItems(list);
    const qtd = items.reduce((a, r) => a + num(r.qtd), 0);
    $('#sideCount').textContent = `${fmtN(items.length)} ${items.length === 1 ? 'ordem' : 'ordens'} · ${fmtQ(qtd)} serviços`;
    const shown = items.slice(0, side.limit);
    const temMes = list.some(podeProgramar);
    $('#sideList').innerHTML = shown.length
      ? shown.map(sideCardHTML).join('') + (items.length > side.limit ? `<button class="btn btn--ghost btn--sm cal-side__more" data-side-more>Mostrar mais ${fmtN(Math.min(60, items.length - side.limit))} de ${fmtN(items.length - side.limit)}</button>` : '')
      : emptyHTML('Nada para agendar', !temMes ? `Só OS pendentes com prazo em ${MES_ATUAL} podem ser programadas, e não há nenhuma nesta seleção.` : side.tab === 'semprog' ? 'Todas as pendentes desta seleção já têm programação.' : 'Nenhuma ordem com estes filtros.');
  }
  const sideCardHTML = (r) => `
    <div class="side-card side-card--${stateOf(r)}" draggable="true" data-id="${r.id}" title="Arraste para um dia para agendar · clique para editar">
      <span class="side-card__grip" aria-hidden="true">⋮⋮</span>
      <div class="side-card__main">
        <div class="side-card__top"><span class="mono">${esc(r.os)}</span><span class="side-card__prazo ${isLate(r) ? 'is-late' : ''}">prazo ${esc(fmtD(r.prazo))}</span></div>
        <div class="side-card__desc">${esc(r.tipo)}${r.desc ? ' · ' + esc(r.desc) : ''}</div>
        <div class="side-card__meta"><span>${esc(r.regiao)}</span><span class="mono">${esc(r.alim)}</span>${r.qtd ? `<span>${esc(fmtQ(num(r.qtd)))} serv.</span>` : ''}${r.hh ? `<span>${esc(num(r.hh).toLocaleString('pt-BR'))} h</span>` : ''}${r.prog ? `<span>prog. ${esc(fmtD(r.prog).slice(0, 5))}</span>` : ''}</div>
      </div>
    </div>`;

  // Drawer do dia
  let openDayKey = null;
  let drawerLimit = 60;

  function openDay(k) {
    openDayKey = k;
    drawerLimit = 60;
    $$('.day.is-selected').forEach((d) => d.classList.remove('is-selected'));
    $(`.day[data-day="${k}"]`)?.classList.add('is-selected');
    renderDrawer(true);
  }

  function renderDrawer(fresh) {
    const k = openDayKey;
    if (!k) return;
    const items = calList().filter((r) => dayOf(r) === k).sort((a, b) => order(a) - order(b) || a.os.localeCompare(b.os));
    const s = { exec: 0, pend: 0, late: 0 };
    items.forEach((r) => s[stateOf(r)]++);
    const d = parseISO(k);
    let dr = $('#drawer');
    if (!dr) {
      dr = document.createElement('aside');
      dr.className = 'drawer'; dr.id = 'drawer';
      dr.setAttribute('aria-label', 'Ordens do dia');
      $('#layer').appendChild(dr);
    }
    const list = items.slice(0, drawerLimit);
    dr.innerHTML = `
      <div class="drawer__head">
        <div class="row">
          <div><h3>${d.getDate()} de ${MONTHS[d.getMonth()]}</h3><p>${cap(WEEKDAYS[d.getDay()])}${k === TODAY ? ' · hoje' : ''} · ${fmtN(items.length)} ordens</p></div>
          <button class="modal__close" data-close-drawer aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="drawer__stats"><span>✓ ${fmtN(s.exec)} executadas</span><span>● ${fmtN(s.pend)} pendentes</span>${s.late ? `<span>⚠ ${fmtN(s.late)} atrasadas</span>` : ''}</div>
      </div>
      <div class="drawer__tools">
        ${diaNoMesAtual(k) ? `<button class="btn btn--primary btn--sm" data-add="${k}">${icon('plus')}Agendar neste dia</button>` : ''}
        ${s.pend + s.late ? `<button class="btn btn--soft btn--sm" data-done-all="${k}">${icon('check')}Executar todas</button>` : ''}
      </div>
      <div class="drawer__list">
        ${list.length ? list.map(cardHTML).join('') : emptyHTML('Dia livre', 'Nenhuma ordem com prazo no período selecionado neste dia.')}
        ${items.length > drawerLimit ? `<button class="btn btn--ghost" data-more>Mostrar mais ${fmtN(Math.min(60, items.length - drawerLimit))} de ${fmtN(items.length - drawerLimit)} restantes</button>` : ''}
      </div>`;
    if (fresh) dr.classList.remove('is-closing');
  }

  const cardHTML = (r) => `
    <div class="os-card os-card--${stateOf(r)}" draggable="true" data-id="${r.id}">
      <span class="os-card__bar"></span>
      <div class="os-card__main">
        <div class="os-card__title"><span class="mono">${esc(r.os)}</span>${statusBadge(r)}</div>
        <div class="os-card__desc" title="${esc(r.desc)}">${esc(r.tipo)}${r.desc ? ' · ' + esc(r.desc) : ''}</div>
        <div class="os-card__meta">${execTag(r.executor)}<span>${esc(r.regiao)}</span><span class="mono">${esc(r.alim)}</span>${r.turma ? `<span class="mono">· ${esc(r.turma)}</span>` : ''}${r.qtd ? `<span>· ${esc(fmtQ(num(r.qtd)))} serv.</span>` : ''}${r.hh ? `<span>· ${esc(num(r.hh).toLocaleString('pt-BR'))} h</span>` : ''}</div>
      </div>
      <div class="os-card__actions">
        ${!isExec(r) ? `<button class="icon-btn icon-btn--done" data-act="done" title="Marcar como executada">${icon('check')}</button>` : ''}
        <button class="icon-btn" data-act="edit" title="Editar">${icon('edit')}</button>
      </div>
    </div>`;

  function closeDrawer() {
    const dr = $('#drawer');
    openDayKey = null;
    $$('.day.is-selected').forEach((d) => d.classList.remove('is-selected'));
    if (!dr) return;
    dr.classList.add('is-closing');
    setTimeout(() => dr.remove(), 280);
  }

  // Regra: só OS pendente com prazo no mês atual pode ser programada, e nunca para depois do fim do mês atual
  const CUR_FROM = TODAY.slice(0, 8) + '01';
  const CUR_TO = lastDay(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1);
  const prazoNoMesAtual = (r) => !!r.prazo && r.prazo >= CUR_FROM && r.prazo <= CUR_TO;
  const MES_ATUAL = `${MONTHS[+TODAY.slice(5, 7) - 1]} de ${TODAY.slice(0, 4)}`;
  const podeProgramar = (r) => !isExec(r) && prazoNoMesAtual(r);
  const diaNoMesAtual = (k) => k >= CUR_FROM && k <= CUR_TO;
  const violaMesAtual = (r, day) => !isExec(r) && prazoNoMesAtual(r) && day > CUR_TO;

  // Arrastar e soltar para reprogramar
  function reschedule(id, day) {
    const r = byId.get(id);
    if (!r || dayOf(r) === day) return;
    if (!isExec(r) && !podeProgramar(r)) {
      toast('Não permitido', `${r.os} tem prazo ${r.prazo ? 'em ' + fmtD(r.prazo) : 'não informado'}. Só OS com prazo em ${MES_ATUAL} podem ser programadas.`, 'warn');
      return;
    }
    if (violaMesAtual(r, day)) {
      toast('Não permitido', `${r.os} tem prazo em ${fmtD(r.prazo)} e não pode passar para o mês seguinte.`, 'warn');
      return;
    }
    const prev = pick(r);
    const patch = isExec(r) ? { exec: day } : { prog: day };
    saveRecord(patch, id);
    render(); renderDrawer();
    toast(prev.prog || prev.exec ? 'Ordem reprogramada' : 'Ordem agendada', `${r.os} → ${fmtD(day)}`, 'ok', () => { saveRecord(prev, id); render(); renderDrawer(); });
  }

  // ---------------------------------------------------------
  // Redistribuir: OS pendentes com prazo no mês atual -> dias do mês atual
  // (nunca depois do prazo nem do último dia do mês)
  // ---------------------------------------------------------
  const redist = { start: TODAY, dias: 'uteis', peso: 'os', escopo: 'semprog', feriados: 'sim', agrupar: 'sim' };
  // Feriados nacionais (fixos + móveis a partir da Páscoa)
  function feriados(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const pascoa = iso(new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1));
    const fixos = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].map((md) => `${y}-${md}`);
    return new Set([...fixos, addDays(pascoa, -48), addDays(pascoa, -47), addDays(pascoa, -2), addDays(pascoa, 60)]);
  }
  const DIAS_OPT = { uteis: [1, 2, 3, 4, 5], segsab: [1, 2, 3, 4, 5, 6], todos: [0, 1, 2, 3, 4, 5, 6] };

  function planRedistribution() {
    const start = redist.start < TODAY ? TODAY : redist.start > CUR_TO ? CUR_TO : redist.start;
    const allow = new Set(DIAS_OPT[redist.dias]);
    const fer = redist.feriados === 'sim' ? feriados(+TODAY.slice(0, 4)) : new Set();
    const days = [];
    for (let k = start; k <= CUR_TO; k = addDays(k, 1)) days.push(k);
    const isOk = (k) => allow.has(parseISO(k).getDay()) && !fer.has(k);
    const okDays = days.filter(isOk);
    const w = (r) => (redist.peso === 'hh' ? num(r.hh) : redist.peso === 'qtd' ? num(r.qtd) : 1);
    const pend = calList().filter(podeProgramar);
    // programação válida = dentro da janela [início, min(prazo, fim do mês)]
    const valid = (r) => r.prog && r.prog >= start && r.prog <= (r.prazo > start ? r.prazo : start);
    const move = pend.filter((r) => redist.escopo === 'todas' || !valid(r));
    const keep = pend.filter((r) => !move.includes(r));
    const load = new Map(days.map((k) => [k, { fixo: 0, novo: 0, n: 0 }]));
    keep.forEach((r) => { const L = load.get(r.prog); if (L) { L.fixo += w(r); L.n++; } });
    // Agrupamento por alimentador: OS do mesmo alimentador (e mesmo limite de prazo) formam um bloco
    // que vai inteiro para um dia; blocos maiores que a capacidade diária ocupam dias seguidos.
    const limitOf = (r) => (r.prazo < start ? start : r.prazo); // prazo já vencido: o quanto antes
    const candOf = (limit) => {
      let c = okDays.filter((k) => k <= limit);
      if (!c.length) c = days.filter((k) => k <= limit);
      return c.length ? c : [start];
    };
    const tot = [...load.values()].reduce((x, L) => x + L.fixo, 0) + move.reduce((x, r) => x + w(r), 0);
    const target = Math.max(tot / Math.max(okDays.length, 1), 1e-9);
    const loadOf = (k) => { const L = load.get(k); return L.fixo + L.novo + L.n * 1e-6; };
    const alimDays = new Map(); // alimentador -> dias em que já tem OS (fixas ou novas)
    const addAlimDay = (al, k) => { if (!alimDays.has(al)) alimDays.set(al, new Set()); alimDays.get(al).add(k); };
    keep.forEach((r) => { if (load.has(r.prog)) addAlimDay(r.alim || '—', r.prog); });
    const put = (r, k) => { const L = load.get(k); L.novo += w(r); L.n++; plan.push([r, k]); };
    const plan = [];
    let semDiaPermitido = 0;

    if (redist.agrupar === 'sim') {
      const blocks = new Map();
      for (const r of move) {
        const key = (r.alim || '—') + '|' + limitOf(r);
        if (!blocks.has(key)) blocks.set(key, { alim: r.alim || '—', limit: limitOf(r), items: [], w: 0 });
        const g = blocks.get(key); g.items.push(r); g.w += w(r);
      }
      // mais urgentes primeiro; entre iguais, os blocos maiores primeiro (encaixam melhor)
      const order = [...blocks.values()].sort((x, y) => x.limit.localeCompare(y.limit) || y.w - x.w || x.alim.localeCompare(y.alim));
      for (const g of order) {
        const cand = candOf(g.limit);
        if (!okDays.some((k) => k <= g.limit)) semDiaPermitido += g.items.length;
        g.items.sort((x, y) => x.prazo.localeCompare(y.prazo) || String(x.os).localeCompare(String(y.os)));
        if (g.w <= target * 1.25 || cand.length === 1) {
          // 1) um dia em que o alimentador já está, se couber; 2) senão o dia menos carregado
          const known = cand.filter((k) => alimDays.get(g.alim)?.has(k));
          let best = known.sort((x, y) => loadOf(x) - loadOf(y))[0];
          if (!best || loadOf(best) + g.w > target * 1.25) best = cand.reduce((x, y) => (loadOf(y) < loadOf(x) ? y : x));
          g.items.forEach((r) => put(r, best));
          addAlimDay(g.alim, best);
        } else {
          // bloco grande: k dias seguidos, escolhendo a sequência menos carregada
          const k = Math.min(cand.length, Math.ceil(g.w / target));
          let bi = 0, bs = Infinity;
          for (let i = 0; i + k <= cand.length; i++) {
            let sum = 0; for (let j = i; j < i + k; j++) sum += loadOf(cand[j]);
            if (sum < bs) { bs = sum; bi = i; }
          }
          const seq = cand.slice(bi, bi + k);
          const per = g.w / k;
          let di = 0, acc = 0;
          for (const r of g.items) {
            if (acc >= per && di < seq.length - 1) { di++; acc = 0; }
            put(r, seq[di]); acc += w(r) || per / g.items.length;
            addAlimDay(g.alim, seq[di]);
          }
        }
      }
    } else {
      const order = move.slice().sort((a, b) => a.prazo.localeCompare(b.prazo) || w(b) - w(a) || String(a.os).localeCompare(String(b.os)));
      for (const r of order) {
        const cand = candOf(limitOf(r));
        if (!okDays.some((k) => k <= limitOf(r))) semDiaPermitido++;
        put(r, cand.reduce((x, y) => (loadOf(y) < loadOf(x) ? y : x)));
      }
    }
    // indicadores do agrupamento
    const perAlim = new Map();
    plan.forEach(([r, k]) => { const al = r.alim || '—'; if (!perAlim.has(al)) perAlim.set(al, new Set()); perAlim.get(al).add(k); });
    const alimN = perAlim.size;
    const alimSplit = [...perAlim.values()].filter((set) => set.size > 1).length;
    const dayAlims = new Map();
    plan.forEach(([r, k]) => { if (!dayAlims.has(k)) dayAlims.set(k, new Map()); const m = dayAlims.get(k); m.set(r.alim || '—', (m.get(r.alim || '—') || 0) + 1); });
    const ok = plan.every(([r, k]) => k <= CUR_TO && (k <= r.prazo || r.prazo < start));
    return { start, days, okDays, isOk, fer, load, plan, keep, pend, semDiaPermitido, ok, w, alimN, alimSplit, dayAlims };
  }

  // Texto com os filtros ativos (só as OS filtradas são redistribuídas)
  // período que corta o mês atual também limita quais OS entram
  const periodoCortaMes = () => state.range.from > CUR_FROM || (!!state.range.to && state.range.to < CUR_TO);
  function activeFiltersText() {
    const parts = FILTERS.filter((f) => state.f[f.key].length)
      .map((f) => `<b>${esc(f.col)}</b>: ${esc(state.f[f.key].join(', '))}`);
    if (state.f.serv) parts.push(`<b>Serviço</b>: ${esc(state.f.serv)}`);
    if (state.f.q.trim()) parts.push(`<b>Busca</b>: “${esc(state.f.q.trim())}”`);
    if (periodoCortaMes()) parts.push(`<b>Prazo</b>: ${rangeLabel(true)}`);
    return parts.length
      ? `Somente as OS filtradas serão redistribuídas — ${parts.join(' · ')}.`
      : 'Nenhum filtro ativo: todas as OS pendentes com prazo no mês entram na redistribuição.';
  }

  function openRedistribute() {
    const m = document.createElement('div');
    m.className = 'modal';
    const d0 = parseISO(TODAY);
    m.innerHTML = `
      <div class="modal__box modal__box--redist" role="dialog" aria-modal="true" aria-labelledby="rdTitle">
        <div class="modal__head">
          <span class="modal__icon">${icon('shuffle')}</span>
          <div><h3 id="rdTitle">Redistribuir ${MONTHS[d0.getMonth()]} de ${d0.getFullYear()}</h3>
          <p>OS pendentes com prazo no mês atual, distribuídas entre ${fmtD(TODAY).slice(0, 5)} e ${fmtD(CUR_TO).slice(0, 5)} — nenhuma passa do prazo nem para o mês seguinte.</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="modal__body">
          <div class="redist__opts">
            <div class="field"><label for="rdStart">A partir de</label><input type="date" id="rdStart" value="${redist.start < TODAY ? TODAY : redist.start}" min="${TODAY}" max="${CUR_TO}"></div>
            <div class="field"><label>Dias</label><div class="group-by" data-rd="dias">
              <button class="period__chip" data-v="uteis">Seg–Sex</button><button class="period__chip" data-v="segsab">Seg–Sáb</button><button class="period__chip" data-v="todos">Todos</button></div></div>
            <div class="field"><label>Equilibrar por</label><div class="group-by" data-rd="peso">
              <button class="period__chip" data-v="os">Nº de OS</button><button class="period__chip" data-v="hh">HH</button><button class="period__chip" data-v="qtd">Serviços (QTD)</button></div></div>
            <div class="field"><label>Quais OS</label><div class="group-by" data-rd="escopo">
              <button class="period__chip" data-v="semprog" title="Sem data, com data já passada ou depois do prazo">Sem programação válida</button><button class="period__chip" data-v="todas" title="Reprograma todas as pendentes do mês">Todas</button></div></div>
            <div class="field"><label>Agrupar por alimentador</label><div class="group-by" data-rd="agrupar">
              <button class="period__chip" data-v="sim" title="OS do mesmo alimentador ficam preferencialmente no mesmo dia">Sim</button><button class="period__chip" data-v="nao">Não</button></div></div>
            <div class="field"><label>Feriados nacionais</label><div class="group-by" data-rd="feriados">
              <button class="period__chip" data-v="sim">Não programar</button><button class="period__chip" data-v="nao">Programar</button></div></div>
          </div>
          <div class="redist__summary" id="rdSummary"></div>
          <div class="redist__chart" id="rdChart"></div>
          <p class="redist__note">${icon('info')}<span>${activeFiltersText()} OS já programadas dentro da janela entram como carga fixa (cinza).</span></p>
        </div>
        <div class="modal__foot">
          <span class="spacer"></span>
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="button" class="btn btn--primary" id="rdApply">${icon('check')}<span>Aplicar</span></button>
        </div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;

    let P;
    const draw = () => {
      $$('[data-rd]', m).forEach((g) => $$('[data-v]', g).forEach((b) => b.classList.toggle('is-active', redist[g.dataset.rd] === b.dataset.v)));
      P = planRedistribution();
      const unitW = redist.peso === 'hh' ? ' h' : '';
      const fmtW = (v) => fmtQ(Math.round(v * 10) / 10) + unitW;
      const moved = P.plan.length;
      const totW = [...P.load.values()].reduce((a, L) => a + L.fixo + L.novo, 0);
      const media = P.okDays.length ? totW / P.okDays.length : 0;
      $('#rdSummary', m).innerHTML = `
        <div><b>${fmtN(P.pend.length)}</b><span>pendentes com prazo no mês</span></div>
        <div><b>${fmtN(moved)}</b><span>serão programadas</span></div>
        <div><b>${fmtN(P.keep.length)}</b><span>mantidas como estão</span></div>
        <div><b>${fmtN(P.okDays.length)}</b><span>dias disponíveis</span></div>
        <div title="Alimentadores que precisaram ocupar mais de um dia"><b>${fmtN(P.alimN)}</b><span>alimentadores · ${fmtN(P.alimN - P.alimSplit)} em um único dia${P.alimSplit ? `, ${fmtN(P.alimSplit)} divididos` : ''}</span></div>
        <div><b>${fmtW(media)}</b><span>média por dia ${redist.peso === 'os' ? '(OS)' : redist.peso === 'hh' ? '(HH)' : '(QTD)'}</span></div>
        <div class="${P.ok ? 'is-ok' : 'is-bad'}"><b>${P.ok ? '✓' : '!'}</b><span>${P.ok ? 'nenhuma passa do prazo/mês' : 'verifique o prazo'}</span></div>`;
      const max = Math.max(1, ...[...P.load.values()].map((L) => L.fixo + L.novo));
      $('#rdChart', m).innerHTML = P.days.length ? P.days.map((k) => {
        const L = P.load.get(k); const dd = parseISO(k); const off = !P.isOk(k);
        const hF = (L.fixo / max) * 100, hN = (L.novo / max) * 100;
        return `<div class="rd-day ${off ? 'is-off' : ''}" title="${fmtD(k)}${P.fer.has(k) ? ' (feriado)' : ''} · ${fmtW(L.novo)} novas${L.fixo ? ' + ' + fmtW(L.fixo) + ' já programadas' : ''}${P.dayAlims.get(k) ? '\n' + P.dayAlims.get(k).size + ' alimentadores: ' + [...P.dayAlims.get(k)].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([a, n]) => a + ' (' + n + ')').join(', ') + (P.dayAlims.get(k).size > 8 ? '…' : '') : ''}">
          <span class="rd-day__v">${L.fixo + L.novo ? fmtW(L.fixo + L.novo) : ''}</span>
          <div class="rd-day__bar"><i class="rd-day__new" style="height:${hN}%"></i><i class="rd-day__fix" style="height:${hF}%"></i></div>
          <span class="rd-day__d">${dd.getDate()}</span>${P.dayAlims.get(k) ? `<span class="rd-day__a" title="alimentadores no dia">${P.dayAlims.get(k).size} al.</span>` : '<span class="rd-day__a"></span>'}<span class="rd-day__w">${P.fer.has(k) ? 'FER' : 'DSTQQSS'[dd.getDay()]}</span>
        </div>`;
      }).join('') : emptyHTML('Sem dias', 'Não há dias disponíveis no mês atual.');
      const ap = $('#rdApply', m);
      ap.disabled = !moved || !P.ok;
      ap.querySelector('span').textContent = moved ? `Aplicar em ${fmtN(moved)} OS` : 'Nada para redistribuir';
    };
    $('#rdStart', m).addEventListener('change', (e) => { redist.start = e.target.value || TODAY; draw(); });
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rd] [data-v]');
      if (!b) return;
      redist[b.parentElement.dataset.rd] = b.dataset.v; draw();
    });
    $('#rdApply', m).onclick = () => {
      if (!P.ok) return;
      const prevs = P.plan.map(([r]) => [r.id, pick(r)]);
      holdPersist = true;
      const prevLog = { ...overlay.redist };
      P.plan.forEach(([r, k]) => {
        // redistribuir de novo mantém a data de antes da 1ª vez; se a OS foi movida à mão no meio, vale a data manual
        const old = overlay.redist[r.id];
        overlay.redist[r.id] = { de: old && old.para === r.prog ? old.de : r.prog || '', para: k };
        saveRecord({ prog: k }, r.id);
      });
      holdPersist = false; persist();
      close();
      state.cal = { y: +TODAY.slice(0, 4), m: +TODAY.slice(5, 7) - 1 };
      render(); renderDrawer();
      toast(`${fmtN(prevs.length)} OS redistribuídas`, `Entre ${fmtD(P.start)} e ${fmtD(CUR_TO)}`, 'ok', () => {
        overlay.redist = prevLog;
        holdPersist = true; prevs.forEach(([id, p]) => saveRecord(p, id)); holdPersist = false; persist();
        render(); renderDrawer();
      });
    };
    draw();
  }

  // ---------------------------------------------------------
  // Resetar a redistribuição (só OS filtradas, pendentes e com prazo no mês atual)
  // ---------------------------------------------------------
  function sourceProg(r) {
    if (r.user) return r.prog || '';
    const { cols, dic } = BASE;
    return dic[cols.prog[+r.id.slice(1)]] || '';
  }

  // escopo 'redist': volta à data de antes da redistribuição; OS movida à mão depois fica como está
  // escopo 'todas': volta à data da planilha, inclusive o que foi agendado à mão
  function planReset(escopo) {
    const out = { items: [], manual: 0 };
    for (const r of calList()) {
      if (!podeProgramar(r)) continue;
      const log = overlay.redist[r.id];
      if (escopo === 'todas') {
        const to = r.user && log && log.para === r.prog ? log.de : sourceProg(r);
        if ((r.prog || '') !== to) out.items.push([r, to]);
      } else if (log) {
        if (log.para === r.prog) out.items.push([r, log.de]);
        else out.manual++;
      }
    }
    return out;
  }

  function openResetRedist() {
    let escopo = planReset('redist').items.length || !planReset('todas').items.length ? 'redist' : 'todas';
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal__box modal__box--reset" role="dialog" aria-modal="true" aria-labelledby="rsTitle">
        <div class="modal__head">
          <span class="modal__icon">${icon('undo')}</span>
          <div><h3 id="rsTitle">Resetar redistribuição</h3><p>OS pendentes com prazo em ${MONTHS[+TODAY.slice(5, 7) - 1]} de ${TODAY.slice(0, 4)}. As executadas não são alteradas.</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="modal__body">
          <div class="field"><label>O que resetar</label><div class="group-by" id="rsScope">
            <button type="button" class="period__chip" data-v="redist">Só a redistribuição</button>
            <button type="button" class="period__chip" data-v="todas">Todos os agendamentos do mês</button></div></div>
          <p class="reset__info" id="rsInfo" aria-live="polite"></p>
          <p class="redist__note">${icon('info')}<span id="rsFilters"></span></p>
        </div>
        <div class="modal__foot">
          <span class="spacer"></span>
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="button" class="btn btn--danger" id="rsApply">${icon('undo')}<span></span></button>
        </div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;
    const hasFilter = FILTERS.some((f) => state.f[f.key].length) || state.f.serv || state.f.q.trim() || periodoCortaMes();
    $('#rsFilters', m).innerHTML = hasFilter
      ? activeFiltersText().replace('serão redistribuídas', 'serão resetadas')
      : 'Nenhum filtro ativo: vale para todas as regiões e alimentadores.';

    let P;
    const draw = () => {
      $$('#rsScope [data-v]', m).forEach((b) => b.classList.toggle('is-active', b.dataset.v === escopo));
      P = planReset(escopo);
      const n = P.items.length, semData = P.items.filter(([, to]) => !to).length;
      const txt = [];
      if (n) {
        txt.push(`<b>${fmtN(n)} OS</b> ${n === 1 ? 'volta' : 'voltam'} para ${escopo === 'todas' ? 'a data da planilha' : 'a data de antes da redistribuição'}.`);
        if (semData) txt.push(`${fmtN(semData)} ${semData === 1 ? 'fica' : 'ficam'} sem data, na lista “OS para agendar”.`);
        if (escopo === 'todas') txt.push('Inclui as OS que você agendou à mão.');
      } else txt.push(escopo === 'todas' ? 'Nenhum agendamento do mês para resetar.' : 'Nenhuma redistribuição para resetar.');
      if (P.manual) txt.push(`${fmtN(P.manual)} OS ${P.manual === 1 ? 'mudou' : 'mudaram'} de dia depois da redistribuição e ${P.manual === 1 ? 'será mantida' : 'serão mantidas'}.`);
      $('#rsInfo', m).innerHTML = txt.join(' ');
      $('#rsApply', m).disabled = !n;
      $('#rsApply span', m).textContent = n ? `Resetar ${fmtN(n)} OS` : 'Nada para resetar';
    };
    $('#rsScope', m).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { escopo = b.dataset.v; draw(); } };
    $('#rsApply', m).onclick = () => {
      const prevLog = { ...overlay.redist };
      const prevs = P.items.map(([r]) => [r.id, r.prog]);
      holdPersist = true;
      P.items.forEach(([r, to]) => { saveRecord({ prog: to }, r.id); delete overlay.redist[r.id]; });
      holdPersist = false; persist();
      close(); render(); renderDrawer();
      toast('Redistribuição resetada', `${fmtN(prevs.length)} OS voltaram à data anterior`, 'ok', () => {
        overlay.redist = prevLog;
        holdPersist = true; prevs.forEach(([id, prog]) => saveRecord({ prog }, id)); holdPersist = false; persist();
        render(); renderDrawer();
      });
    };
    draw();
  }

  // ---------------------------------------------------------
  // Ações rápidas
  // ---------------------------------------------------------
  function markDone(id) {
    const r = byId.get(id);
    if (!r) return;
    const prev = pick(r);
    saveRecord({ status: 'EXECUTADO', exec: r.prog && r.prog <= TODAY ? r.prog : TODAY }, id);
    render(); renderDrawer();
    toast('Ordem executada', r.os, 'ok', () => { saveRecord(prev, id); render(); renderDrawer(); });
  }

  function markDayDone(day) {
    const items = calList().filter((r) => !isExec(r) && r.prog === day);
    const prevs = items.map((r) => [r.id, pick(r)]);
    const execDay = day <= TODAY ? day : TODAY;
    items.forEach((r) => saveRecord({ status: 'EXECUTADO', exec: execDay }, r.id));
    render(); renderDrawer();
    toast(`${fmtN(items.length)} ordens executadas`, `Dia ${fmtD(day)}`, 'ok', () => { prevs.forEach(([id, p]) => saveRecord(p, id)); render(); renderDrawer(); });
  }

  // ---------------------------------------------------------
  // Modal criar / editar
  // ---------------------------------------------------------
  function datalist(id, field) {
    const vals = [...new Set(DB.map((r) => r[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')).slice(0, 400);
    return `<datalist id="${id}">${vals.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;
  }

  const endOfMonth = (d) => { const x = parseISO(d); return lastDay(x.getFullYear(), x.getMonth()); };

  function openForm(id, presetDay) {
    const r = id ? byId.get(id) : null;
    const day = presetDay && diaNoMesAtual(presetDay) ? presetDay : TODAY;
    const v = r ? pick(r) : {
      ...blank(), status: 'PENDENTE', executor: 'PROPRIO', classificacao: 'CARTEIRA',
      prog: day, prazo: endOfMonth(day), regiao: singleOf('regiao'), tipo: singleOf('tipo'),
      recurso: singleOf('recurso'), prioridade: singleOf('prioridade'), executor: singleOf('executor') || 'PROPRIO',
    };
    const f = (name, label, opts = {}) => {
      let ctl;
      if (opts.area) ctl = `<textarea id="f_${name}" name="${name}">${esc(v[name])}</textarea>`;
      else if (opts.options) {
        const list = opts.options.includes(v[name]) || !v[name] ? opts.options : [v[name], ...opts.options];
        ctl = `<select id="f_${name}" name="${name}">${opts.blank !== false ? '<option value="">—</option>' : ''}${list.map((o) => `<option value="${esc(o)}" ${o === v[name] ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      } else ctl = `<input id="f_${name}" name="${name}" type="${opts.type || 'text'}" value="${esc(v[name])}" ${opts.list ? `list="${opts.list}"` : ''} ${opts.step ? `step="${opts.step}"` : ''} ${opts.req ? 'required' : ''} autocomplete="off">`;
      return `<div class="field ${opts.c || 'c2'}"><label for="f_${name}">${label}${opts.req ? ' <span class="req">*</span>' : ''}</label>${ctl}</div>`;
    };
    const SN = ['SIM', 'NÃO'];

    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <form class="modal__box" novalidate role="dialog" aria-modal="true" aria-labelledby="mTitle">
        <div class="modal__head">
          <div class="modal__icon">${icon(r ? 'edit' : 'plus')}</div>
          <div><h3 id="mTitle">${r ? 'Editar ordem de serviço' : 'Nova ordem de serviço'}</h3>
          <p>${r ? `${esc(r.os)} · ${r.user ? 'criada no painel' : 'BASE_PCP_CARTEIRA'}` : 'Campos da carteira (BASE_PCP_CARTEIRA)'}</p></div>
          <button type="button" class="modal__close" data-close aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="modal__body">
          <div class="form-section">
            <h4>Status</h4>
            <div class="status-switch">
              <label class="st-pend"><input type="radio" name="status" value="PENDENTE" ${v.status !== 'EXECUTADO' ? 'checked' : ''}><i></i>Pendente</label>
              <label class="st-exec"><input type="radio" name="status" value="EXECUTADO" ${v.status === 'EXECUTADO' ? 'checked' : ''}><i></i>Executada</label>
            </div>
          </div>
          <div class="form-section">
            <h4>Ordem</h4>
            <div class="form-grid">
              ${f('os', 'OS de correção', { req: true })}
              ${f('executor', 'Recurso executor', { options: ['PROPRIO', 'EPS', 'PRONTIDAO'], blank: false })}
              ${f('classificacao', 'Classificação', { list: 'dlClass' })}
              ${f('regiao', 'Região', { req: true, list: 'dlReg' })}
              ${f('alim', 'Alimentador', { req: true, list: 'dlAlim' })}
              ${f('chave', 'Chave direcionadora')}
              ${f('placa', 'Placa')}
              ${f('ucs', 'UCS', { type: 'number' })}
              ${f('classeucs', 'Classe UCS', { list: 'dlClasseUcs' })}
            </div>
          </div>
          <div class="form-section">
            <h4>Defeito</h4>
            <div class="form-grid">
              ${f('tipo', 'Tipo de defeito', { req: true, list: 'dlTipo' })}
              ${f('prioridade', 'Prioridade', { list: 'dlPrio' })}
              ${f('recurso', 'Recurso', { list: 'dlRec' })}
              ${f('desc', 'Defeito', { c: 'c6', area: true })}
              ${f('qtd', 'Quantidade', { type: 'number' })}
              ${f('icd', 'ICD', { type: 'number' })}
              ${f('icdf', 'ICD formal', { type: 'number' })}
              ${f('hh', 'HH associado', { type: 'number', step: '0.01' })}
              ${f('potdeslig', 'Potencial desligamento', { options: SN })}
              ${f('plano', 'Nome do plano', { list: 'dlPlano' })}
            </div>
          </div>
          <div class="form-section">
            <h4>Execução</h4>
            <div class="form-grid">
              ${f('turma', 'Turma executora', { list: 'dlTurma' })}
              ${f('empresa', 'Empresa', { list: 'dlEmp' })}
              ${f('recreal', 'Recurso real', { options: ['PROPRIO', 'EPS', 'PRONTIDAO'] })}
              ${f('escala', 'Escala', { options: ['TURNO (6X3)', 'ADM (5X2)'] })}
              ${f('contabpm', 'Contabiliza PM', { options: SN })}
              ${f('planoqual', 'Plano qualidade', { options: SN })}
              ${f('vclick', 'Validação exec. Click', { options: ['CLICK', 'FORA CLICK'] })}
              ${f('sclick', 'Status Click', { options: ['SIM', 'NAO'] })}
            </div>
          </div>
          <div class="form-section">
            <h4>Agendamento</h4>
            <div class="form-grid">
              ${f('prog', 'Data programada', { type: 'date', req: true })}
              ${f('prazo', 'Prazo', { type: 'date', req: true })}
              ${f('exec', 'Data de execução', { type: 'date' })}
              ${f('obs', 'Observações (painel)', { c: 'c6', area: true })}
            </div>
          </div>
          ${datalist('dlPrio', 'prioridade')}${datalist('dlReg', 'regiao')}${datalist('dlAlim', 'alim')}
          ${datalist('dlTipo', 'tipo')}${datalist('dlRec', 'recurso')}${datalist('dlTurma', 'turma')}
          ${datalist('dlClass', 'classificacao')}${datalist('dlPlano', 'plano')}${datalist('dlEmp', 'empresa')}${datalist('dlClasseUcs', 'classeucs')}
        </div>
        <div class="modal__foot">
          ${r ? `<button type="button" class="btn btn--danger" data-del>${icon('trash')}<span>Excluir</span></button>` : ''}
          <span class="spacer"></span>
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="submit" class="btn btn--primary">${icon('check')}${r ? 'Salvar alterações' : 'Criar ordem'}</button>
        </div>
      </form>`;
    $('#layer').appendChild(m);

    const form = m.querySelector('form');
    const execInput = form.elements.exec;
    const syncExec = () => {
      const done = form.elements.status.value === 'EXECUTADO';
      execInput.closest('.field').style.opacity = done ? 1 : 0.5;
      if (done && !execInput.value) execInput.value = form.elements.prog.value && form.elements.prog.value <= TODAY ? form.elements.prog.value : TODAY;
    };
    // Data programada só é liberada para pendente com prazo no mês atual; fora disso fica como estava
    const progInput = form.elements.prog, progField = progInput.closest('.field');
    const progNote = document.createElement('small');
    progNote.className = 'field__note';
    progNote.textContent = `Só OS com prazo em ${MES_ATUAL} podem ser programadas.`;
    progField.appendChild(progNote);
    const progLocked = () => form.elements.status.value !== 'EXECUTADO' && !prazoNoMesAtual({ prazo: form.elements.prazo.value });
    let progLivre = progInput.value; // volta se o prazo voltar para o mês atual
    const syncProg = () => {
      const lock = progLocked();
      if (lock && !progInput.readOnly) { progLivre = progInput.value; progInput.value = r ? r.prog || '' : ''; }
      if (!lock && progInput.readOnly) progInput.value = progLivre;
      progInput.readOnly = lock;
      progField.classList.toggle('is-locked', lock);
      progNote.hidden = !lock;
      progField.querySelector('.req').hidden = lock || form.elements.status.value === 'EXECUTADO';
    };
    form.addEventListener('change', (e) => {
      if (e.target.name === 'status' || e.target.name === 'prazo') syncProg();
      if (e.target.name === 'status') syncExec();
    });
    syncProg();
    syncExec();
    setTimeout(() => form.elements[r && !progLocked() ? 'prog' : 'os'].focus(), 80);

    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;

    const del = m.querySelector('[data-del]');
    if (del) {
      del.onclick = () => {
        if (!del.dataset.armed) { del.dataset.armed = '1'; del.querySelector('span').textContent = 'Confirmar exclusão'; return; }
        deleteRecord(r.id); close(); buildFilters(); render(); renderDrawer();
        toast('Ordem excluída', r.os, 'danger');
      };
    }

    form.onsubmit = (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      let ok = true;
      $$('.field', form).forEach((fl) => fl.classList.remove('is-invalid'));
      ['os', 'regiao', 'alim', 'tipo', 'prog', 'prazo'].forEach((k) => {
        if (k === 'prog' && (progLocked() || data.status === 'EXECUTADO')) return;
        if (!String(data[k] || '').trim()) { form.elements[k].closest('.field').classList.add('is-invalid'); ok = false; }
      });
      if (data.status === 'EXECUTADO' && !data.exec) { execInput.closest('.field').classList.add('is-invalid'); ok = false; }
      if (!ok) { toast('Campos obrigatórios', 'Preencha os campos destacados.', 'warn'); return; }
      if (data.status !== 'EXECUTADO' && violaMesAtual({ status: data.status, prazo: data.prazo }, data.prog)) {
        form.elements.prog.closest('.field').classList.add('is-invalid');
        toast('Programação inválida', `Prazo no mês atual: programe até ${fmtD(CUR_TO)}.`, 'warn');
        return;
      }
      if (data.status !== 'EXECUTADO') data.exec = '';
      Object.keys(data).forEach((k) => (data[k] = String(data[k]).trim()));
      const saved = saveRecord(data, r?.id);
      close();
      buildFilters();
      render();
      renderDrawer();
      toast(r ? 'Ordem atualizada' : 'Ordem criada', `${saved.os} · ${fmtD(dayOf(saved))}`, 'ok');
      requestAnimationFrame(() => $(`tr[data-id="${saved.id}"]`)?.classList.add('is-flash'));
    };
  }

  // ---------------------------------------------------------
  // Serviços (agrupado por DEFEITO normalizado)
  // ---------------------------------------------------------
  function aggregateServices(list) {
    const map = new Map();
    for (const r of list) {
      let g = map.get(r.serv);
      if (!g) {
        g = { serv: r.serv, tipos: new Map(), n: 0, e: 0, p: 0, late: 0, qE: 0, qP: 0, hE: 0, hP: 0, os: new Set(), crit: { ALTA: 0, 'MÉDIA': 0, BAIXA: 0 } };
        map.set(r.serv, g);
      }
      const q = num(r.qtd), h = num(r.hh);
      g.n++; g.os.add(r.os);
      g.tipos.set(r.tipo || '—', (g.tipos.get(r.tipo || '—') || 0) + 1);
      if (isExec(r)) { g.e++; g.qE += q; g.hE += h; }
      else {
        g.p++; g.qP += q; g.hP += h;
        if (isLate(r)) g.late++;
        if (r.crit) g.crit[r.crit]++;
      }
    }
    return [...map.values()].map((g) => ({
      ...g,
      tipo: [...g.tipos.entries()].sort((a, b) => b[1] - a[1])[0][0],
      nOS: g.os.size,
      pct: g.n ? g.e / g.n : 0,
    }));
  }

  const SERV_SORTS = {
    pend: (a, b) => b.p - a.p || b.n - a.n,
    late: (a, b) => b.late - a.late || b.p - a.p,
    hh: (a, b) => b.hP - a.hP || b.p - a.p,
    total: (a, b) => b.n - a.n,
    pct: (a, b) => a.pct - b.pct || b.p - a.p,
    az: (a, b) => a.serv.localeCompare(b.serv, 'pt-BR'),
  };


  function renderServices(list) {
    const all = aggregateServices(list).sort(SERV_SORTS[state.servSort]);
    $$('#servSort [data-s]').forEach((b) => b.classList.toggle('is-active', b.dataset.s === state.servSort));

    // resumo
    const withPend = all.filter((g) => g.p);
    const tot = all.reduce((a, g) => ({ n: a.n + g.n, p: a.p + g.p, late: a.late + g.late, hP: a.hP + g.hP, crit: a.crit + g.crit.ALTA }), { n: 0, p: 0, late: 0, hP: 0, crit: 0 });
    const top = withPend.slice().sort(SERV_SORTS.pend)[0];
    const sum = [
      { k: 'sv', ic: 'tool', cls: '', label: 'Serviços distintos', v: all.length, foot: `${fmtN(withPend.length)} com pendências` },
      { k: 'sp', ic: 'clock', cls: 'kpi--pend', label: 'Ordens pendentes', v: tot.p, foot: `de ${fmtN(tot.n)} no período` },
      { k: 'sa', ic: 'alert', cls: 'kpi--late', label: 'Pendentes criticidade alta', v: tot.crit, foot: `${fmtN(tot.late)} com prazo vencido` },
      { k: 'sh', ic: 'bolt', cls: 'kpi--week', label: 'HH pendente', v: Math.round(tot.hP), suffix: ' h', foot: top ? `Maior fila: ${top.serv}` : 'Sem pendências' },
    ];
    const box = $('#servKpis');
    if (!box.children.length) {
      box.innerHTML = sum.map((k) => `
        <div class="kpi ${k.cls}" data-k="${k.k}">
          <div class="kpi__icon">${icon(k.ic)}</div>
          <div class="kpi__label">${k.label}</div>
          <div class="kpi__value">0</div>
          <div class="kpi__foot"></div>
        </div>`).join('');
    }
    sum.forEach((k) => {
      const el = box.querySelector(`[data-k="${k.k}"]`);
      countUp(el.querySelector('.kpi__value'), k.v, { suffix: k.suffix || '' });
      el.querySelector('.kpi__foot').textContent = k.foot;
      el.querySelector('.kpi__foot').title = k.foot;
    });

    // lista
    const rows = all.slice(0, state.servLimit);
    const maxN = Math.max(1, ...rows.map((g) => g.n));
    $('#servCount').textContent = `${fmtN(all.length)} serviços`;
    $('#servBody').innerHTML = rows.length ? rows.map((g, i) => {
      const parts = g.serv.split(' > ');
      const leaf = parts.pop();
      const pct = Math.round(g.pct * 100);
      return `<tr data-serv="${esc(g.serv)}" style="animation-delay:${Math.min(i, 25) * 18}ms">
        <td class="sv-name" title="${esc(g.serv)}"><span class="sv-path">${esc(parts.join(' › '))}</span><strong>${esc(leaf)}</strong></td>
        <td><span class="tag">${esc(g.tipo)}</span></td>
        <td class="sv-bar-cell">
          <div class="sv-bar" style="width:${Math.max(8, (g.n / maxN) * 100)}%">
            ${g.e ? `<span class="hbars__seg hbars__seg--exec" style="flex:${g.e}"></span>` : ''}
            ${g.p ? `<span class="hbars__seg hbars__seg--pend" style="flex:${g.p}"></span>` : ''}
          </div>
          <span class="sub"><b>${fmtN(g.e)}</b> exec. · <b>${fmtN(g.p)}</b> pend.${g.late ? ` · <span class="is-late-date">${fmtN(g.late)} atras.</span>` : ''}</span>
        </td>
        <td class="num">${fmtN(g.nOS)}</td>
        <td class="num">${fmtQ(g.qP)}<span class="sub">exec. ${fmtQ(g.qE)}</span></td>
        <td class="num">${fmtQ(g.hP)} h<span class="sub">exec. ${fmtQ(g.hE)} h</span></td>
        <td class="sv-crit">
          ${g.crit.ALTA ? `<span class="crit crit--alta" title="Pendentes criticidade alta">Alta ${fmtN(g.crit.ALTA)}</span>` : ''}
          ${g.crit['MÉDIA'] ? `<span class="crit crit--media" title="Pendentes criticidade média">Média ${fmtN(g.crit['MÉDIA'])}</span>` : ''}
          ${g.crit.BAIXA ? `<span class="crit crit--baixa" title="Pendentes criticidade baixa">Baixa ${fmtN(g.crit.BAIXA)}</span>` : ''}
          ${!g.crit.ALTA && !g.crit['MÉDIA'] && !g.crit.BAIXA ? '<span class="muted">—</span>' : ''}
        </td>
        <td class="num"><span class="pct" style="--p:${pct}">${pct}%</span></td>
        <td class="col-actions"><button class="icon-btn" data-open-serv title="Ver ordens deste serviço" aria-label="Ver ordens deste serviço">${icon('chevR')}</button></td>
      </tr>`;
    }).join('') : `<tr><td colspan="9">${emptyHTML('Nenhum serviço encontrado', 'Ajuste os filtros, a busca ou o período.')}</td></tr>`;
    $('#servMore').innerHTML = all.length > state.servLimit
      ? `<button class="btn btn--ghost btn--sm" data-serv-more>Mostrar mais ${fmtN(Math.min(60, all.length - state.servLimit))} (${fmtN(all.length - state.servLimit)} restantes)</button>` : '';
  }

  function openService(serv) {
    state.f.serv = serv;
    state.ordRange = !!(state.range.from || state.range.to);
    state.page = 1;
    syncFilterUI();
    bump();
    go('ordens', 'PENDENTE');
  }

  // ---------------------------------------------------------
  // Exportar CSV
  // ---------------------------------------------------------
  function exportCSV() {
    if (state.view === 'equipes') { exportTeams('csv'); return; }
    const q0 = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    if (state.view === 'servicos') {
      const all = aggregateServices(rangeList(filtered())).sort(SERV_SORTS[state.servSort]);
      const head = ['SERVICO', 'TIPO_DEFEITO', 'ORDENS', 'EXECUTADAS', 'PENDENTES', 'ATRASADAS', 'OS_DISTINTAS', 'QTD_PENDENTE', 'QTD_EXECUTADA', 'HH_PENDENTE', 'HH_EXECUTADO', 'PEND_CRIT_ALTA', 'PEND_CRIT_MEDIA', 'PEND_CRIT_BAIXA', 'PCT_EXECUCAO'];
      const n = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
      const csv = '\uFEFF' + [head.join(';'), ...all.map((g) => [g.serv, g.tipo, g.n, g.e, g.p, g.late, g.nOS, n(g.qP), n(g.qE), n(g.hP), n(g.hE), g.crit.ALTA, g.crit['MÉDIA'], g.crit.BAIXA, n(g.pct * 100)].map(q0).join(';'))].join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = `servicos_${TODAY}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('Exportação concluída', `${fmtN(all.length)} serviços exportados`, 'ok');
      return;
    }
    const base = viewUsesRange() ? rangeList(filtered()) : filtered();
    const rows = state.view === 'ordens' ? sorted(tabList(base)) : base;
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const cell = (r, c) => {
      if (c === '_dataExec') return fmtD(dayOf(r)).replace('—', ''); // mesma regra da planilha
      if (c === 'prazo') return fmtD(r.prazo).replace('—', '');
      return r[c];
    };
    const csv = '\uFEFF' + [SHEET_COLS.map((c) => c[0]).join(';'),
      ...rows.map((r) => SHEET_COLS.map(([, c]) => q(cell(r, c))).join(';'))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `base_pcp_carteira_${TODAY}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Exportação concluída', `${fmtN(rows.length)} ordens exportadas`, 'ok');
  }

  function saveBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  // ---------------------------------------------------------
  // Equipes: ranking das turmas pelo que foi executado (DATA_EXEC) no período
  // ---------------------------------------------------------
  const team = { preset: 'semana', from: '', to: '', metric: 'n' };
  const TEAM_M = { n: ['OS executadas', 'OS'], q: ['Serviços executados', 'serviços'], h: ['HH executado', 'HH'] };
  const fmtM = (k, v) => (k === 'h' ? fmtH(v) : fmtQ(Math.round(v * 10) / 10));

  function teamRange(p, day) {
    const d = parseISO(day), y = d.getFullYear(), m = d.getMonth(), q = Math.floor(m / 3) * 3;
    if (p === 'semana') { const a = addDays(day, -((d.getDay() + 6) % 7)); return [a, addDays(a, 6)]; } // segunda a domingo
    if (p === 'mes') return [firstDay(y, m), lastDay(y, m)];
    if (p === 'tri') return [firstDay(y, q), lastDay(y, q + 2)];
    return [firstDay(y, 0), lastDay(y, 11)];
  }
  // A mesma OS pode ter linhas de vários prazos ou classificações com a mesma execução: conta uma vez.
  // Fica a linha do prazo mais recente; entre iguais, a que já veio EXECUTADO da planilha.
  function uniqueExecs(list) {
    const best = new Map(), teste = (r) => r.obs.startsWith('TESTE:');
    for (const r of list) {
      if (!isExec(r) || !r.exec) continue;
      const k = r.os + '\u0001' + r.exec, o = best.get(k);
      if (!o || (teste(o) !== teste(r) ? teste(o) : r.prazo > o.prazo)) best.set(k, r);
    }
    return [...best.values()];
  }
  function rankTeams(rows, from, to, metric) {
    const m = new Map(); let sem = 0;
    for (const r of rows) {
      if (r.exec < from || r.exec > to) continue;
      if (!r.turma) { sem++; continue; }
      let g = m.get(r.turma);
      if (!g) m.set(r.turma, (g = { turma: r.turma, n: 0, q: 0, h: 0, dias: new Set(), alims: new Set(), regs: new Map(), items: [] }));
      g.n++; g.q += num(r.qtd); g.h += num(r.hh); g.dias.add(r.exec); g.alims.add(r.alim); g.regs.set(r.regiao, (g.regs.get(r.regiao) || 0) + 1); g.items.push(r);
    }
    const rank = [...m.values()].sort((a, b) => b[metric] - a[metric] || b.n - a.n || b.h - a.h || a.turma.localeCompare(b.turma));
    return { rank, sem };
  }
  const teamPeriodLabel = () => (team.preset === 'range' ? '' : { semana: 'Semana de ', mes: 'Mês: ', tri: 'Trimestre: ', ano: 'Ano: ' }[team.preset]) + `${fmtD(team.from)} a ${fmtD(team.to)}`;
  const topReg = (g) => [...g.regs].sort((a, b) => b[1] - a[1])[0][0] || 'Não informado';
  let TEAMS = { rank: [], rows: [] };

  function renderTeams(list) {
    const rows = uniqueExecs(list);
    if (!team.from) { // abre no período mais recente que tem execuções
      const all = DB.reduce((a, r) => (isExec(r) && r.exec <= TODAY && r.exec > a ? r.exec : a), '');
      [team.from, team.to] = teamRange(team.preset, all || TODAY);
    }
    const { rank, sem } = rankTeams(rows, team.from, team.to, team.metric);
    TEAMS = { rank, rows };
    const M = team.metric;
    $$('#teamPeriod [data-tp]').forEach((b) => b.classList.toggle('is-active', b.dataset.tp === team.preset));
    $$('#teamMetric [data-tm]').forEach((b) => b.classList.toggle('is-active', b.dataset.tm === M));
    $('#teamFrom').value = team.from; $('#teamTo').value = team.to;
    $('#teamInfo').textContent = teamPeriodLabel();
    const S = rank.reduce((a, g) => ({ n: a.n + g.n, q: a.q + g.q, h: a.h + g.h }), { n: 0, q: 0, h: 0 });
    const f1 = (v) => fmtQ(Math.round(v * 10) / 10);
    $('#teamKpis').innerHTML = [
      ['trophy', '', 'Turmas com execução', fmtN(rank.length), rank.length ? `Média de ${f1(S.n / rank.length)} OS por turma` : 'Nenhuma no período'],
      ['checkCircle', 'kpi--exec', 'OS executadas', fmtN(S.n), 'cada OS contada uma vez'],
      ['tool', '', 'Serviços (QTD)', fmtQ(S.q), 'soma das quantidades'],
      ['clock', 'kpi--week', 'HH executado', fmtH(S.h), rank.length ? `Média de ${fmtH(S.h / rank.length)} por turma` : ''],
    ].map(([ic, cls, l, v, f]) => `<div class="kpi ${cls}"><div class="kpi__icon">${icon(ic)}</div><div class="kpi__label">${l}</div><div class="kpi__value">${v}</div><div class="kpi__foot">${f}</div></div>`).join('');

    $('#podium').innerHTML = rank.slice(0, 3).map((g, i) => `
      <button type="button" class="podium__card podium__card--${i + 1}" data-turma="${esc(g.turma)}">
        <span class="podium__pos">${i + 1}º</span>
        <span class="podium__main"><strong>${esc(g.turma)}</strong><small>${esc(topReg(g))}</small></span>
        <span class="podium__val"><b>${fmtM(M, g[M])}</b><small>${TEAM_M[M][0]}</small></span>
        <span class="podium__foot">${['n', 'q', 'h'].filter((k) => k !== M).map((k) => `<span>${fmtM(k, g[k])}${k === 'h' ? ' de HH' : ' ' + TEAM_M[k][1]}</span>`).join('')}<span>${fmtN(g.dias.size)} ${g.dias.size === 1 ? 'dia' : 'dias'}</span></span>
      </button>`).join('');
    $('#teamBarHead').textContent = TEAM_M[M][0];
    const max = Math.max(1e-9, rank[0]?.[M] || 0);
    $('#teamBody').innerHTML = rank.length ? rank.map((g, i) => `
      <tr data-turma="${esc(g.turma)}" tabindex="0" style="animation-delay:${Math.min(i, 25) * 18}ms">
        <td class="num"><span class="team-pos ${i < 3 ? 'is-top' : ''}">${i + 1}º</span></td>
        <td><strong>${esc(g.turma)}</strong><span class="sub">${esc(topReg(g))}${g.regs.size > 1 ? ` +${g.regs.size - 1}` : ''}</span></td>
        <td class="team-bar"><i style="width:${Math.max(1, (g[M] / max) * 100)}%"></i></td>
        <td class="num">${fmtN(g.n)}</td><td class="num">${f1(g.q)}</td><td class="num">${fmtH(g.h)}</td>
        <td class="num">${fmtN(g.dias.size)}</td><td class="num">${f1(g.n / g.dias.size)}</td><td class="num">${fmtN(g.alims.size)}</td>
      </tr>`).join('') : `<tr><td colspan="9">${emptyHTML('Nenhuma execução neste período', 'Escolha outro período ou ajuste os filtros.')}</td></tr>`;
    $('#teamHint').textContent = `Clique numa turma para ver tudo o que ela executou. O período usa a data de execução, e os filtros do topo também valem.${sem ? ` ${fmtN(sem)} OS executadas no período estão sem TURMA_EXECUTORA e ficaram fora do ranking.` : ''}`;
  }

  function shiftTeam(dir) {
    if (team.preset === 'range') {
      const n = Math.round((parseISO(team.to) - parseISO(team.from)) / 864e5) + 1;
      team.from = addDays(team.from, dir * n); team.to = addDays(team.to, dir * n);
    } else [team.from, team.to] = teamRange(team.preset, dir > 0 ? addDays(team.to, 1) : addDays(team.from, -1));
    render();
  }

  function exportTeams(kind) {
    const { rank } = TEAMS;
    if (!rank.length) { toast('Nada para exportar', 'Nenhuma turma com execução no período.', 'warn'); return; }
    const r1 = (v) => Math.round(v * 100) / 100;
    const head = ['POSICAO', 'TURMA_EXECUTORA', 'REGIAO_PRINCIPAL', 'OS_EXECUTADAS', 'SERVICOS_QTD', 'HH', 'DIAS_COM_EXECUCAO', 'OS_POR_DIA', 'ALIMENTADORES', 'DE', 'ATE'];
    const rows = rank.map((g, i) => [i + 1, g.turma, topReg(g), g.n, r1(g.q), r1(g.h), g.dias.size, r1(g.n / g.dias.size), g.alims.size, fmtD(team.from), fmtD(team.to)]);
    const name = `ranking_equipes_${team.from}_a_${team.to}.${kind}`;
    saveBlob(kind === 'csv' ? window.OSExport.csv(head, rows) : window.OSExport.xlsx('Ranking', head, rows), name);
    toast('Exportação concluída', name, 'ok');
  }

  function openTeam(turma) {
    const pos = TEAMS.rank.findIndex((g) => g.turma === turma), g = TEAMS.rank[pos];
    if (!g) return;
    const M = team.metric, f1 = (v) => fmtQ(Math.round(v * 10) / 10);
    const items = g.items.slice().sort((a, b) => b.exec.localeCompare(a.exec) || a.alim.localeCompare(b.alim) || a.os.localeCompare(b.os));
    // resumo nos períodos fixos, contados a partir da última execução da turma no período escolhido
    const ref = items[0].exec;
    const periods = [['semana', 'Semana'], ['mes', 'Mês'], ['tri', 'Trimestre'], ['ano', 'Ano']].map(([p, l]) => {
      const [a, b] = teamRange(p, ref), { rank } = rankTeams(TEAMS.rows, a, b, M), i = rank.findIndex((x) => x.turma === turma);
      return { l, a, b, i, of: rank.length, g: rank[i] };
    });
    const by = (key) => {
      const m = new Map();
      for (const r of g.items) { const k = r[key] || 'Não informado'; const o = m.get(k) || { n: 0, q: 0, h: 0 }; o.n++; o.q += num(r.qtd); o.h += num(r.hh); m.set(k, o); }
      return [...m].sort((a, b) => b[1].n - a[1].n);
    };
    const block = (title, key, lim = 8) => {
      const all = by(key), mx = all[0][1].n;
      return `<div class="team-block"><h4>${title}${all.length > lim ? ` <small>${lim} maiores de ${fmtN(all.length)}</small>` : ''}</h4>${all.slice(0, lim).map(([k, o]) => `
        <div class="team-line"><div><span title="${esc(k)}">${esc(k.replace(/ > /g, ' › '))}</span><b>${fmtN(o.n)} OS</b></div><i style="width:${(o.n / mx) * 100}%"></i><small>${f1(o.q)} serviços · ${fmtH(o.h)}</small></div>`).join('')}</div>`;
    };
    // evolução: por dia até 31 dias, por semana até um trimestre, depois por mês
    const span = Math.round((parseISO(team.to) - parseISO(team.from)) / 864e5) + 1;
    const mode = span <= 31 ? 'dia' : span <= 100 ? 'semana' : 'mês';
    const cols = [];
    for (let k = team.from; k <= team.to;) {
      let end = mode === 'dia' ? k : mode === 'semana' ? addDays(k, (7 - parseISO(k).getDay()) % 7) : lastDay(+k.slice(0, 4), +k.slice(5, 7) - 1);
      if (end > team.to) end = team.to;
      cols.push({ a: k, b: end, v: 0 });
      k = addDays(end, 1);
    }
    for (const r of g.items) cols.find((c) => r.exec >= c.a && r.exec <= c.b).v += M === 'n' ? 1 : num(M === 'q' ? r.qtd : r.hh);
    const cmax = Math.max(1e-9, ...cols.map((c) => c.v));

    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal__box modal__box--team" role="dialog" aria-modal="true" aria-labelledby="tmTitle">
        <div class="modal__head"><span class="modal__icon">${icon('trophy')}</span>
          <div><h3 id="tmTitle">Turma ${esc(turma)}</h3><p>${pos + 1}º lugar de ${fmtN(TEAMS.rank.length)} em ${TEAM_M[M][0]} · ${teamPeriodLabel()}</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button></div>
        <div class="modal__body">
          <div class="redist__summary team-sum">
            <div><b>${fmtN(g.n)}</b><span>OS executadas</span></div><div><b>${f1(g.q)}</b><span>serviços (QTD)</span></div><div><b>${fmtH(g.h)}</b><span>de HH</span></div>
            <div><b>${fmtN(g.dias.size)}</b><span>dias com execução</span></div><div><b>${f1(g.n / g.dias.size)}</b><span>OS por dia</span></div><div><b>${fmtN(g.alims.size)}</b><span>alimentadores</span></div>
          </div>
          <h4 class="team-h">${TEAM_M[M][0]} por ${mode}</h4>
          <div class="redist__chart team-chart">${cols.map((c) => { const d = parseISO(c.a); return `<div class="rd-day" title="${fmtD(c.a)}${c.b !== c.a ? ' a ' + fmtD(c.b) : ''}: ${fmtM(M, c.v)}"><span class="rd-day__v">${c.v ? f1(c.v) : ''}</span><div class="rd-day__bar"><i class="rd-day__new" style="height:${(c.v / cmax) * 100}%"></i></div><span class="rd-day__d">${mode === 'mês' ? MONTHS_S[d.getMonth()] : mode === 'dia' ? d.getDate() : fmtD(c.a).slice(0, 5)}</span></div>`; }).join('')}</div>
          <h4 class="team-h">Semana, mês, trimestre e ano <small>com base em ${fmtD(ref)}</small></h4>
          <div class="table-wrap"><table class="table table--mini"><thead><tr><th>Período</th><th>Datas</th><th class="num">OS</th><th class="num">Serviços</th><th class="num">HH</th><th class="num">Posição</th></tr></thead>
            <tbody>${periods.map((p) => `<tr><td><strong>${p.l}</strong></td><td>${fmtD(p.a)} a ${fmtD(p.b)}</td><td class="num">${fmtN(p.g.n)}</td><td class="num">${f1(p.g.q)}</td><td class="num">${fmtH(p.g.h)}</td><td class="num">${p.i + 1}º de ${fmtN(p.of)}</td></tr>`).join('')}</tbody></table></div>
          <div class="team-blocks">${block('Tipo de defeito', 'tipo')}${block('Serviços', 'serv')}${block('Alimentadores', 'alim')}${block('Regiões', 'regiao')}${block('Recurso', 'recurso')}${block('Prioridade', 'prioridade')}</div>
          <h4 class="team-h">OS executadas <small>${fmtN(items.length)} no período</small></h4>
          <div class="table-wrap"><table class="table table--mini"><thead><tr><th>Execução</th><th>OS</th><th>Região</th><th>Alimentador</th><th>Defeito</th><th class="num">Qtd</th><th class="num">HH</th></tr></thead><tbody id="tmRows"></tbody></table></div>
          <div class="pager" id="tmMore"></div>
        </div>
        <div class="modal__foot"><span class="spacer"></span><button type="button" class="btn btn--ghost" data-close>Fechar</button>
          <button type="button" class="btn btn--primary" id="tmExport">${icon('download')}<span>Exportar OS da turma (XLSX)</span></button></div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;
    let lim = 0;
    const more = () => {
      $('#tmRows', m).insertAdjacentHTML('beforeend', items.slice(lim, lim + 50).map((r) => `<tr><td>${fmtD(r.exec)}</td><td class="mono">${esc(r.os)}</td><td>${esc(r.regiao)}</td><td class="mono">${esc(r.alim)}</td><td class="col-desc" title="${esc(r.desc)}">${esc(r.desc || r.tipo)}</td><td class="num">${r.qtd ? f1(num(r.qtd)) : '—'}</td><td class="num">${r.hh ? f1(num(r.hh)) : '—'}</td></tr>`).join(''));
      lim += 50;
      const rest = items.length - lim;
      $('#tmMore', m).innerHTML = rest > 0 ? `<button type="button" class="btn btn--ghost btn--sm">Mostrar mais ${fmtN(Math.min(50, rest))} de ${fmtN(rest)}</button>` : '';
      if (rest > 0) $('#tmMore button', m).onclick = more;
    };
    more();
    $('#tmExport', m).onclick = () => {
      const head = ['TURMA_EXECUTORA', 'DATA_EXEC', 'OS_CORRECAO', 'REGIAO', 'ALIMENTADOR', 'CH_DIRECIONADORA', 'TIPO_DEFEITO', 'DEFEITO', 'QTD', 'HH_ASSOC', 'RECURSO', 'PRIORIDADE', 'PRAZO'];
      const v = (x) => (x ? num(x) : '');
      const name = `turma_${turma.replace(/[^\w-]+/g, '_')}_${team.from}_a_${team.to}.xlsx`;
      saveBlob(window.OSExport.xlsx('OS executadas', head, items.map((r) => [r.turma, fmtD(r.exec), r.os, r.regiao, r.alim, r.chave, r.tipo, r.desc, v(r.qtd), v(r.hh), r.recurso, r.prioridade, r.prazo ? fmtD(r.prazo) : ''])), name);
      toast('Exportação concluída', name, 'ok');
    };
  }

  // ---------------------------------------------------------
  // Relatório: PRIORIDADE = SEM DIRECIONAMENTO e PLANO_QUALIDADE = SIM
  // ---------------------------------------------------------
  const SEMDIR_COLS = [['REGIAO', 'regiao'], ['ALIMENTADOR', 'alim'], ['CH_DIRECIONADORA', 'chave'], ['OS_CORRECAO', 'os'], ['PRIORIDADE', 'prioridade'], ['QTD', 'qtd'], ['TIPO_DEFEITO', 'tipo']];
  const isSemDir = (r) => r.prioridade.trim().toUpperCase() === 'SEM DIRECIONAMENTO' && r.planoqual.trim().toUpperCase() === 'SIM';
  function openSemDir() {
    const all = filtered().filter(isSemDir).sort((a, b) => a.regiao.localeCompare(b.regiao) || a.alim.localeCompare(b.alim) || a.os.localeCompare(b.os));
    const temPeriodo = !!(state.range.from || state.range.to);
    let porPeriodo = temPeriodo && viewUsesRange(), rows = []; // começa com o que está aplicado na tela
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal__box modal__box--reset" role="dialog" aria-modal="true" aria-labelledby="sdTitle">
        <div class="modal__head"><span class="modal__icon">${icon('file')}</span>
          <div><h3 id="sdTitle">Sem direcionamento</h3><p>PRIORIDADE = SEM DIRECIONAMENTO e PLANO_QUALIDADE = SIM</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button></div>
        <div class="modal__body">
          ${temPeriodo ? `<div class="field"><label>Prazo</label><div class="group-by" id="sdPer">
            <button type="button" class="period__chip" data-v="1">${esc(cap(rangeLabel(true)))}</button><button type="button" class="period__chip" data-v="">Todos os prazos</button></div></div>` : ''}
          <p class="reset__info" id="sdInfo" aria-live="polite"></p>
          <p class="reset__info">Colunas: ${SEMDIR_COLS.map(([c]) => c).join(', ')}.</p>
          <p class="redist__note">${icon('info')}<span id="sdFilters"></span></p>
        </div>
        <div class="modal__foot"><span class="spacer"></span><button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="button" class="btn btn--soft" data-kind="csv">${icon('download')}CSV</button>
          <button type="button" class="btn btn--primary" data-kind="xlsx">${icon('download')}XLSX</button></div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;
    const draw = () => {
      rows = porPeriodo ? all.filter(inRange) : all;
      const regs = new Map(); rows.forEach((r) => regs.set(r.regiao || 'Não informado', (regs.get(r.regiao || 'Não informado') || 0) + 1));
      $$('#sdPer [data-v]', m).forEach((b) => b.classList.toggle('is-active', !!b.dataset.v === porPeriodo));
      $('#sdInfo', m).innerHTML = rows.length ? `<b>${fmtN(rows.length)} ${rows.length === 1 ? 'linha' : 'linhas'}</b> no relatório: ${[...regs].map(([k, n]) => `${esc(k)} ${fmtN(n)}`).join(' · ')}.` : 'Nenhuma OS atende à regra com os filtros atuais.';
      $('#sdFilters', m).textContent = 'Filtros aplicados: ' + [`Prazo: ${porPeriodo ? rangeLabel(true) : 'todos'}`, ...filterLines()].join(' · ');
      $$('[data-kind]', m).forEach((b) => (b.disabled = !rows.length));
    };
    if (temPeriodo) $('#sdPer', m).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { porPeriodo = !!b.dataset.v; draw(); } };
    draw();
    $$('[data-kind]', m).forEach((b) => (b.onclick = () => {
      const head = SEMDIR_COLS.map(([c]) => c);
      const data = rows.map((r) => SEMDIR_COLS.map(([, f]) => (f === 'qtd' && r.qtd ? num(r.qtd) : r[f])));
      const name = `sem_direcionamento_plano_qualidade_${TODAY}.${b.dataset.kind}`;
      saveBlob(b.dataset.kind === 'csv' ? window.OSExport.csv(head, data) : window.OSExport.xlsx('Sem direcionamento', head, data), name);
      close();
      toast('Relatório gerado', name, 'ok');
    }));
  }

  // ---------------------------------------------------------
  // Relatório do calendário em PDF (mês exibido + filtros aplicados)
  // ---------------------------------------------------------
  const rel = { conteudo: 'lista', sit: 'todas' };
  function filterLines() {
    const nome = { regiao: 'Região', tipo: 'Defeito', recurso: 'Recurso', executor: 'Executor', prioridade: 'Prioridade' };
    const out = FILTERS.filter((f) => state.f[f.key].length)
      .map((f) => `${nome[f.key]}: ${state.f[f.key].map((v) => v || 'Não informado').join(', ')}`);
    if (state.f.serv) out.push(`Serviço: ${state.f.serv}`);
    if (state.f.q.trim()) out.push(`Busca: “${state.f.q.trim()}”`);
    return out;
  }
  function reportData() {
    const { y, m } = state.cal;
    const from = firstDay(y, m), to = lastDay(y, m);
    const okSit = (r) => rel.sit === 'todas' || (rel.sit === 'exec') === isExec(r);
    const list = calList();
    const byDay = new Map();
    const T = { n: 0, exec: 0, pend: 0, late: 0, serv: 0, hh: 0 };
    for (const r of list) {
      const k = dayOf(r);
      if (!k || k < from || k > to || !okSit(r)) continue;
      if (!byDay.has(k)) byDay.set(k, { n: 0, exec: 0, pend: 0, late: 0, serv: 0, hh: 0, items: [] });
      const g = byDay.get(k);
      g.items.push(r);
      for (const o of [g, T]) { o.n++; o[stateOf(r)]++; o.serv += num(r.qtd); o.hh += num(r.hh); }
    }
    const semData = list.filter((r) => !isExec(r) && !r.prog && r.prazo >= from && r.prazo <= to).length;

    const first = new Date(y, m, 1).getDay(), dias = new Date(y, m + 1, 0).getDate();
    const semanas = [];
    for (let i = 0; i < Math.ceil((first + dias) / 7) * 7; i++) {
      const dt = new Date(y, m, 1 - first + i), k = iso(dt);
      if (i % 7 === 0) semanas.push([]);
      semanas[semanas.length - 1].push({ n: 0, ...byDay.get(k), dia: dt.getDate(), fora: dt.getMonth() !== m, hoje: k === TODAY });
    }
    const filtros = [`Prazo: ${rangeLabel(true)}`, ...filterLines()];

    const SIT = { exec: ['Executada', 'green'], pend: ['Pendente', 'amber'], late: ['Atrasada', 'red'] };
    const pl = (n, a, b) => `${fmtN(n)} ${n === 1 ? a : b}`;
    const now = new Date();
    return {
      titulo: `Calendário de OS - ${cap(MONTHS[m])} de ${y}`,
      geradoEm: `${fmtD(TODAY)} às ${pad(now.getHours())}:${pad(now.getMinutes())}`,
      fonte: BASE.fonte + (BASE.teste ? ' · modo teste: pendentes com DATA_EXEC contadas como executadas' : ''),
      filtros,
      situacao: { todas: 'todas', pend: 'somente pendentes', exec: 'somente executadas' }[rel.sit],
      kpis: [
        ['OS no calendário', fmtN(T.n), 'dark'], ['Executadas', fmtN(T.exec), 'green'], ['Pendentes no prazo', fmtN(T.pend), 'amber'], ['Atrasadas', fmtN(T.late), 'red'],
        ['Serviços (QTD)', fmtQ(T.serv)], ['HH', fmtH(T.hh)], ...(rel.sit === 'exec' ? [] : [['Sem data, prazo no mês', fmtN(semData)]]),
      ],
      semanas,
      dias: rel.conteudo !== 'lista' ? [] : [...byDay].sort((a, b) => a[0].localeCompare(b[0])).map(([k, g]) => ({
        titulo: `${cap(WEEKDAYS[parseISO(k).getDay()])}, ${fmtD(k)}`,
        resumo: [pl(g.n, 'OS', 'OS'), g.exec && pl(g.exec, 'executada', 'executadas'), g.pend && pl(g.pend, 'pendente', 'pendentes'), g.late && pl(g.late, 'atrasada', 'atrasadas'), `${fmtQ(g.serv)} serviços`, `${fmtH(g.hh)} de HH`].filter(Boolean).join('  ·  '),
        itens: g.items.sort((a, b) => a.alim.localeCompare(b.alim) || a.os.localeCompare(b.os)).map((r) => ({
          os: r.os, alim: r.alim, regiao: r.regiao, desc: r.desc || r.tipo, qtd: r.qtd ? fmtQ(num(r.qtd)) : '', hh: r.hh ? fmtQ(num(r.hh)) : '',
          recurso: r.recurso, turma: r.turma, prazo: fmtD(r.prazo), sit: SIT[stateOf(r)][0], cor: SIT[stateOf(r)][1],
        })),
      })),
      n: T.n,
    };
  }

  function openReport() {
    const m = document.createElement('div');
    m.className = 'modal';
    const { y, m: mo } = state.cal;
    m.innerHTML = `
      <div class="modal__box modal__box--reset" role="dialog" aria-modal="true" aria-labelledby="rpTitle">
        <div class="modal__head"><span class="modal__icon">${icon('file')}</span>
          <div><h3 id="rpTitle">Relatório em PDF</h3><p>Calendário de ${MONTHS[mo]} de ${y}, com os filtros aplicados.</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button></div>
        <div class="modal__body">
          <div class="field"><label>Conteúdo</label><div class="group-by" data-rp="conteudo">
            <button type="button" class="period__chip" data-v="lista">Calendário + lista de OS</button><button type="button" class="period__chip" data-v="cal">Só o calendário</button></div></div>
          <div class="field" style="margin-top:14px"><label>Situação das OS</label><div class="group-by" data-rp="sit">
            <button type="button" class="period__chip" data-v="todas">Todas</button><button type="button" class="period__chip" data-v="pend">Pendentes</button><button type="button" class="period__chip" data-v="exec">Executadas</button></div></div>
          <p class="reset__info" id="rpInfo" aria-live="polite"></p>
          <p class="redist__note">${icon('info')}<span id="rpFilters"></span></p>
        </div>
        <div class="modal__foot"><span class="spacer"></span>
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="button" class="btn btn--primary" id="rpGo">${icon('download')}<span>Baixar PDF</span></button></div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;
    let R, D;
    const draw = () => {
      $$('[data-rp]', m).forEach((g) => $$('[data-v]', g).forEach((b) => b.classList.toggle('is-active', rel[g.dataset.rp] === b.dataset.v)));
      D = reportData(); R = window.OSRelatorio.report(D);
      $('#rpInfo', m).innerHTML = D.n ? `<b>${fmtN(D.n)} OS</b> em <b>${fmtN(R.pages)} ${R.pages === 1 ? 'página' : 'páginas'}</b>.` : 'Nenhuma OS no calendário deste mês com esta seleção.';
      $('#rpFilters', m).textContent = 'Filtros: ' + D.filtros.join(' · ');
      $('#rpGo', m).disabled = !D.n;
    };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-rp] [data-v]'); if (b) { rel[b.parentElement.dataset.rp] = b.dataset.v; draw(); } });
    $('#rpGo', m).onclick = async () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await R.blob());
      a.download = `calendario_os_${y}-${pad(mo + 1)}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      close();
      toast('Relatório gerado', a.download, 'ok');
    };
    draw();
  }

  // ---------------------------------------------------------
  // Relatório por escrito da Visão geral (WhatsApp)
  // ---------------------------------------------------------
  const ZAP = [['resumo', 'Resumo'], ['meta', 'Meta'], ['regiao', 'Região'], ['alim', 'Alimentador'], ['turma', 'Turma'], ['empresa', 'Empresa'],
    ['classificacao', 'Classificação'], ['prioridade', 'Prioridade'], ['tipo', 'Pendentes por defeito'], ['agenda', 'Agenda'], ['diario', 'Executadas por dia']];
  const ZAP_CURTO = ['resumo', 'meta', 'regiao', 'tipo'];
  let zapSel = new Set(ZAP.map(([k]) => k));

  function zapText() {
    const NI = 'Não informado';
    const list = rangeList(filtered());
    const novo = () => ({ e: 0, p: 0, l: 0, qe: 0, qp: 0, ql: 0, hp: 0, he: 0 });
    const add = (o, r) => {
      const q = num(r.qtd), h = num(r.hh);
      if (isExec(r)) { o.e++; o.qe += q; o.he += h; } else { o.p++; o.qp += q; o.hp += h; if (isLate(r)) { o.l++; o.ql += q; } }
    };
    const groupBy = (rows, key) => { const m = new Map(); for (const r of rows) { const k = key(r); if (!m.has(k)) m.set(k, novo()); add(m.get(k), r); } return [...m]; };
    const T = novo(); list.forEach((r) => add(T, r));
    const n = T.e + T.p, q = T.qe + T.qp;
    const pc = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0).toLocaleString('pt-BR') + '%';
    const sv = (v) => `${fmtQ(v)} ${v === 1 ? 'serviço' : 'serviços'}`;
    const sec = [];
    const push = (k, title, lines) => { if (zapSel.has(k) && lines.length) sec.push([`*${title}*`, ...lines].join('\n')); };

    const now = new Date(), fl = filterLines(), MO = metaInfo(list, n, T.e), MS = metaInfo(list, q, T.qe);
    sec.push(['📊 *RELATÓRIO DE ORDENS DE SERVIÇO*', 'NPP - Núcleo de Produção e Produtividade', '',
      `📅 Prazo: ${cap(rangeLabel(true))}`, `🕒 Atualizado em ${fmtD(TODAY)} às ${pad(now.getHours())}:${pad(now.getMinutes())}`,
      ...(fl.length ? fl.map((f) => `🔎 ${f}`) : ['🔎 Sem filtros']),
      ...(BASE.teste ? ['⚠️ Modo teste: pendentes com DATA_EXEC contadas como executadas'] : [])].join('\n'));

    push('resumo', 'RESUMO', [
      `📋 Total: *${fmtN(n)} OS* | ${sv(q)}`,
      `✅ Executadas: *${fmtN(T.e)} OS* (${pc(T.e, n)}) | ${sv(T.qe)} (${pc(T.qe, q)})`,
      `🟡 Pendentes: *${fmtN(T.p)} OS* (${pc(T.p, n)}) | ${sv(T.qp)} (${pc(T.qp, q)})`,
      `🔴 Atrasadas: *${fmtN(T.l)} OS* | ${sv(T.ql)}`,
      `⏱️ HH: *${fmtH(T.hp)}* pendentes | ${fmtH(T.he)} executadas`]);
    if (MO) push('meta', `🎯 ${MO.txt.toUpperCase()}`, MO.dias ? [
      `• OS: *${MO.pct == null ? '—' : MO.pct.toLocaleString('pt-BR') + '%'}* da meta (${fmtN(T.e)} de ${fmtQ(MO.meta)})`,
      `• Serviços: *${MS.pct == null ? '—' : MS.pct.toLocaleString('pt-BR') + '%'}* da meta (${fmtQ(T.qe)} de ${fmtQ(MS.meta)})`] : ['• Ainda sem meta para comparar']);

    // mesmos agrupamentos e limite (10) do card da Visão geral
    for (const [k, G] of Object.entries(GROUPS)) {
      if (!zapSel.has(k)) continue;
      const g = groupBy(list, (r) => r[k] || NI).sort((a, b) => (a[0] === NI) - (b[0] === NI) || (b[1].e + b[1].p) - (a[1].e + a[1].p));
      const lines = g.slice(0, 10).map(([name, v]) => `• ${name}: *${fmtN(v.e)} de ${fmtN(v.e + v.p)} OS* (${pc(v.e, v.e + v.p)}) | ${fmtQ(v.qe)} de ${fmtQ(v.qe + v.qp)} serv. (${pc(v.qe, v.qe + v.qp)})`);
      push(k, `EXECUTADAS POR ${G.label.toUpperCase()}${g.length > 10 ? ` (10 maiores de ${fmtN(g.length)})` : ''}`, lines);
    }
    const pend = list.filter((r) => !isExec(r));
    push('tipo', 'PENDENTES POR TIPO DE DEFEITO', groupBy(pend, (r) => r.tipo || NI).sort((a, b) => b[1].p - a[1].p)
      .map(([name, v]) => `• ${name}: *${fmtN(v.p)} OS* | ${sv(v.qp)}`));

    const dia = (k) => `${cap(WEEKDAYS[parseISO(k).getDay()].slice(0, 3))} ${fmtD(k).slice(0, 5)}`;
    const ag = groupBy(pend.filter((r) => r.prog), (r) => r.prog).sort((a, b) => a[0].localeCompare(b[0]));
    let prox = ag.filter(([k]) => k >= TODAY).slice(0, 12);
    const venc = !prox.length && ag.length;
    if (venc) prox = ag.reverse().slice(0, 12);
    push('agenda', venc ? '📆 PROGRAMAÇÕES VENCIDAS' : '📆 PRÓXIMOS AGENDAMENTOS', prox.length
      ? prox.map(([k, v]) => `• ${dia(k)}: *${fmtN(v.p)} OS* | ${sv(v.qp)}`) : ['• Nenhuma OS programada']);

    const ini = addDays(TODAY, -44);
    const ex = groupBy(list.filter((r) => isExec(r) && r.exec >= ini && r.exec <= TODAY), (r) => r.exec).sort((a, b) => b[0].localeCompare(a[0]));
    const S = ex.reduce((a, [, v]) => [a[0] + v.e, a[1] + v.qe], [0, 0]);
    push('diario', 'EXECUTADAS POR DIA (últimos 45 dias)', ex.length
      ? [`Total: *${fmtN(S[0])} OS* | ${sv(S[1])}`, ...ex.map(([k, v]) => `• ${dia(k)}: *${fmtN(v.e)} OS* | ${sv(v.qe)}`)] : ['• Nenhuma execução no intervalo']);
    return sec.join('\n\n');
  }

  function openZap() {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal__box modal__box--zap" role="dialog" aria-modal="true" aria-labelledby="zpTitle">
        <div class="modal__head"><span class="modal__icon">${icon('chat')}</span>
          <div><h3 id="zpTitle">Relatório para WhatsApp</h3><p>Visão geral com o período e os filtros aplicados. Dá para editar o texto antes de enviar.</p></div>
          <button class="modal__close" data-close aria-label="Fechar">${icon('x')}</button></div>
        <div class="modal__body">
          <div class="field"><label>Modelo</label><div class="group-by" id="zpModel">
            <button type="button" class="period__chip" data-v="full">Completo</button><button type="button" class="period__chip" data-v="short">Resumido</button></div></div>
          <div class="field"><label>Seções</label><div class="zap-secs" id="zpSecs">${ZAP.map(([k, l]) => `<label><input type="checkbox" value="${k}"><span>${l}</span></label>`).join('')}</div></div>
          <div class="field"><label for="zpText">Texto</label><textarea id="zpText" rows="14" spellcheck="false"></textarea></div>
        </div>
        <div class="modal__foot"><small id="zpCount"></small><span class="spacer"></span>
          <button type="button" class="btn btn--ghost" id="zpOpen" title="Copia o texto e abre o WhatsApp Web; depois é só colar na conversa">${icon('chat')}<span>Copiar e abrir WhatsApp Web</span></button>
          <button type="button" class="btn btn--primary" id="zpCopy">${icon('copy')}<span>Copiar texto</span></button></div>
      </div>`;
    $('#layer').appendChild(m);
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    m._close = close;
    const ta = $('#zpText', m);
    const count = () => { $('#zpCount', m).textContent = `${fmtN(ta.value.length)} caracteres`; };
    const draw = () => {
      $$('#zpSecs input', m).forEach((c) => { c.checked = zapSel.has(c.value); });
      const full = zapSel.size === ZAP.length, short = zapSel.size === ZAP_CURTO.length && ZAP_CURTO.every((k) => zapSel.has(k));
      $$('#zpModel [data-v]', m).forEach((b) => b.classList.toggle('is-active', b.dataset.v === 'full' ? full : short));
      ta.value = zapText(); ta.scrollTop = 0; count();
    };
    ta.oninput = count;
    $('#zpModel', m).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { zapSel = new Set(b.dataset.v === 'full' ? ZAP.map(([k]) => k) : ZAP_CURTO); draw(); } };
    $('#zpSecs', m).onchange = (e) => { if (e.target.checked) zapSel.add(e.target.value); else zapSel.delete(e.target.value); draw(); };
    const copy = async () => {
      try { await navigator.clipboard.writeText(ta.value); return true; }
      catch { ta.focus(); ta.select(); return document.execCommand('copy'); }
    };
    const done = (ok) => toast(ok ? 'Texto copiado' : 'Não foi possível copiar', ok ? 'Cole na conversa do WhatsApp' : 'Selecione o texto e copie manualmente.', ok ? 'ok' : 'warn');
    $('#zpCopy', m).onclick = async () => done(await copy());
    // o texto vai pela área de transferência, não pelo endereço: sem limite de tamanho e sem dados na URL
    $('#zpOpen', m).onclick = async () => { const ok = await copy(); done(ok); if (ok) window.open('https://web.whatsapp.com/', '_blank', 'noopener'); };
    draw();
  }

  // ---------------------------------------------------------
  // Atualizar base (arquivo XLSX/CSV escolhido na Visão geral)
  // ---------------------------------------------------------
  function resetAfterBase() {
    $('#toasts').innerHTML = ''; // "Desfazer" antigos apontam para linhas da base anterior
    closeDrawer();
    loadData();
    FILTERS.forEach((f) => { const has = new Set(DB.map((r) => r[f.key])); state.f[f.key] = state.f[f.key].filter((v) => has.has(v)); });
    if (state.f.serv && !DB.some((r) => r.serv === state.f.serv)) state.f.serv = '';
    state.page = 1;
    syncFilterUI();
    render();
  }

  // grava antes de trocar: se o navegador recusar, a base atual continua valendo
  async function useBase(base, ov) {
    if (base === window.OS_DATA) await window.OSImport.store.del();
    else await window.OSImport.store.set({ base, overlay: ov });
    BASE = base; overlay = ov;
    persist();
    resetAfterBase();
  }

  function importModal() {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal__box modal__box--base" role="dialog" aria-modal="true" aria-labelledby="bsTitle">
        <div class="modal__head"><span class="modal__icon">${icon('upload')}</span>
          <div style="min-width:0"><h3 id="bsTitle">Atualizando base</h3><p id="bsFile"></p></div></div>
        <div class="modal__body" id="bsBody" aria-live="polite"><div class="base-load"><span></span></div><p class="reset__info" id="bsMsg">Abrindo arquivo…</p></div>
        <div class="modal__foot" id="bsFoot" hidden></div>
      </div>`;
    m._close = () => {}; // não fecha no meio da leitura
    $('#layer').appendChild(m);
    return m;
  }

  async function importBase(file) {
    const m = importModal();
    $('#bsFile', m).textContent = file.name;
    const close = () => { m.classList.add('is-closing'); setTimeout(() => m.remove(), 200); };
    const foot = (html) => { const f = $('#bsFoot', m); f.hidden = false; f.innerHTML = '<span class="spacer"></span>' + html; $$('[data-close]', f).forEach((b) => (b.onclick = close)); m._close = close; };
    const fail = (err, title = 'A base não foi atualizada') => {
      $('#bsTitle', m).textContent = title;
      $('#bsBody', m).innerHTML = `<p class="reset__info">${esc(err?.message || 'Erro ao ler o arquivo.')}</p><p class="redist__note">${icon('info')}<span>Os dados anteriores continuam no painel.</span></p>`;
      foot('<button type="button" class="btn btn--primary" data-close>Entendi</button>');
    };
    const prev = { base: BASE, overlay: JSON.parse(JSON.stringify(overlay)), n: DB.length };
    let parsed;
    try { parsed = await window.OSImport.read(file, (t) => { $('#bsMsg', m).textContent = t; }); } catch (err) { console.error(err); fail(err); return; }

    // mantém o modo de leitura em uso; CSV exportado do painel já traz o status final
    const apply = async (teste) => {
      const base = window.OSImport.build(parsed, teste);
      const [ov, st] = migrateOverlay(prev.base, base, prev.overlay);
      try { await useBase(base, ov); }
      catch (err) { console.error(err); throw new Error('O navegador não conseguiu guardar a base (sem espaço ou em janela anônima).'); }
      summary(teste, st);
    };
    const summary = (teste, st) => {
      let e = 0, mes = 0, mn = '', mx = '', semPrazo = 0;
      for (const r of DB) {
        if (isExec(r)) e++;
        if (!r.prazo) { semPrazo++; continue; }
        if (prazoNoMesAtual(r)) mes++;
        if (!mn || r.prazo < mn) mn = r.prazo;
        if (r.prazo > mx) mx = r.prazo;
      }
      const avisos = [];
      if (BASE.total < prev.n * 0.5) avisos.push(`O arquivo tem bem menos linhas que a base anterior (${fmtN(BASE.total)} contra ${fmtN(prev.n)}). Confira se é o arquivo completo.`);
      if (!mes) avisos.push('Nenhuma OS tem prazo no mês atual. Use o período "Tudo" para ver os dados.');
      if (semPrazo) avisos.push(`${fmtN(semPrazo)} linhas estão sem prazo válido e só aparecem no período "Tudo".`);
      if (parsed.avisos.length) avisos.push(`Colunas ausentes, que ficaram vazias: ${parsed.avisos.join(', ')}.`);
      if (st.perdidos) avisos.push(`${fmtN(st.perdidos)} ajustes feitos no painel eram de OS que não estão no arquivo novo e saíram.`);
      const aj = [];
      if (st.mantidos) aj.push(`${fmtN(st.mantidos)} agendamentos e edições do painel foram mantidos.`);
      if (st.atualizados) aj.push(`Em ${fmtN(st.atualizados)}, passou a valer o que veio no arquivo.`);
      const nTeste = parsed.doPainel ? 0 : parsed.rows.filter((r) => r.prog && r.status === 'PENDENTE').length;
      $('#bsTitle', m).textContent = 'Base atualizada';
      $('#bsBody', m).innerHTML = `
        <div class="redist__summary base-sum">
          <div><b>${fmtN(DB.length)}</b><span>${DB.length === 1 ? 'ordem' : 'ordens'}</span></div>
          <div><b>${fmtN(e)}</b><span>executadas</span></div>
          <div><b>${fmtN(DB.length - e)}</b><span>pendentes</span></div>
          <div><b>${fmtN(mes)}</b><span>com prazo no mês atual</span></div>
        </div>
        <p class="reset__info">Prazos de ${fmtD(mn)} a ${fmtD(mx)}. ${aj.join(' ')}</p>
        ${avisos.map((a) => `<p class="base-warn">${icon('alert')}<span>${esc(a)}</span></p>`).join('')}
        ${nTeste ? `<label class="base-teste"><input type="checkbox" id="bsTeste" ${teste ? 'checked' : ''}><span><b>Modo teste:</b> contar como executadas as ${fmtN(nTeste)} pendentes que têm DATA_EXEC</span></label>` : ''}`;
      foot(`<button type="button" class="btn btn--ghost" id="bsUndo">${icon('undo')}Voltar à base anterior</button><button type="button" class="btn btn--primary" data-close>${icon('check')}Concluir</button>`);
      const busy = async (fn) => {
        m._close = () => {}; $$('button, input', m).forEach((b) => (b.disabled = true));
        try { await fn(); } catch (err) { fail(err, 'Não foi possível concluir'); }
      };
      $('#bsUndo', m).onclick = () => busy(async () => { await useBase(prev.base, prev.overlay); close(); toast('Base anterior restaurada', prev.base.fonte, 'ok'); });
      const ck = $('#bsTeste', m);
      if (ck) ck.onchange = () => busy(() => apply(ck.checked));
    };
    try { await apply(!parsed.doPainel && !!prev.base?.teste); } catch (err) { fail(err); }
  }

  // ---------------------------------------------------------
  // Toast
  // ---------------------------------------------------------
  function toast(title, sub = '', kind = 'ok', undo) {
    const t = document.createElement('div');
    t.className = 'toast' + (kind === 'warn' ? ' toast--warn' : kind === 'danger' ? ' toast--danger' : '');
    t.innerHTML = `<span class="toast__icon">${icon(kind === 'ok' ? 'check' : kind === 'warn' ? 'alert' : 'trash')}</span>
      <div style="flex:1;min-width:0"><strong>${esc(title)}</strong><small>${esc(sub)}</small></div>
      ${undo ? `<button class="btn btn--sm" style="color:#C3E08E">${icon('undo')}Desfazer</button>` : ''}`;
    $('#toasts').appendChild(t);
    const leave = () => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 350); };
    if (undo) t.querySelector('button').onclick = () => { undo(); leave(); };
    setTimeout(leave, undo ? 6000 : 3500);
  }

  // ---------------------------------------------------------
  // Eventos
  // ---------------------------------------------------------
  function bindEvents() {
    $('#btnZap').onclick = openZap;
    $('#btnSemDir').onclick = openSemDir;
    // Equipes
    $('#teamPeriod').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tp]');
      if (!b) return;
      team.preset = b.dataset.tp; team.from = team.to = ''; // volta ao período mais recente
      render();
    });
    $('#teamPrev').onclick = () => shiftTeam(-1);
    $('#teamNext').onclick = () => shiftTeam(1);
    const teamDates = (e) => {
      const v = e.target.value, de = e.target.id === 'teamFrom';
      if (!v) return;
      team.preset = 'range';
      if (de) { team.from = v; if (team.to < v) team.to = v; } else { team.to = v; if (team.from > v) team.from = v; }
      render();
    };
    $('#teamFrom').onchange = teamDates; $('#teamTo').onchange = teamDates;
    $('#teamMetric').addEventListener('click', (e) => { const b = e.target.closest('[data-tm]'); if (b) { team.metric = b.dataset.tm; render(); } });
    $('#teamExport').onclick = () => exportTeams('xlsx');
    $('#view-equipes').addEventListener('click', (e) => { const t = e.target.closest('[data-turma]'); if (t) openTeam(t.dataset.turma); });
    $('#teamBody').addEventListener('keydown', (e) => { const t = e.target.closest('[data-turma]'); if (t && e.key === 'Enter') openTeam(t.dataset.turma); });
    $('#btnBase').onclick = () => $('#baseFile').click();
    $('#baseFile').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importBase(f); };
    // outra aba trocou a base: recarrega para não gravar ajustes na linha errada
    window.addEventListener('storage', (e) => {
      if (e.key !== STORE_KEY || !e.newValue) return;
      try { if ((JSON.parse(e.newValue).base || '') !== (overlay.base || '')) location.reload(); } catch { /* ignora */ }
    });

    // Navegação
    $$('.nav__item[data-view]').forEach((b) => (b.onclick = () => { state.ordRange = false; go(b.dataset.view, b.dataset.tab); }));

    // Período (prazo) da visão geral
    $('#period').addEventListener('click', (e) => {
      const b = e.target.closest('[data-preset]');
      if (!b) return;
      setRange(b.dataset.preset);
      side.limit = 60;
      render(); renderDrawer();
    });
    ['#pFrom', '#pTo'].forEach((s) => $(s).addEventListener('change', () => {
      setRange('custom', $('#pFrom').value, $('#pTo').value);
      side.limit = 60;
      render(); renderDrawer();
    }));
    $('#ordRangeClear').onclick = () => { state.ordRange = false; render(); };
    $('#servChipClear').onclick = () => { state.f.serv = ''; syncFilterUI(); bump(); render(); };

    // Serviços
    $('#servSort').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      state.servSort = b.dataset.s; state.servLimit = 60;
      renderServices(rangeList(filtered()));
    });
    $('#view-servicos').addEventListener('click', (e) => {
      if (e.target.closest('[data-serv-more]')) { state.servLimit += 60; renderServices(rangeList(filtered())); return; }
      const tr = e.target.closest('tr[data-serv]');
      if (tr) openService(tr.dataset.serv);
    });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-action]');
      if (a) { if (a.dataset.action === 'nova') openForm(null, openDayKey); else exportCSV(); return; }
      const g = e.target.closest('[data-goto]');
      if (g) go(g.dataset.goto);
    });

    $('#btnToggle').onclick = () => {
      const app = $('#app');
      if (window.innerWidth < 900) {
        app.classList.toggle('is-mobile-open');
        if (app.classList.contains('is-mobile-open')) {
          const bd = document.createElement('div');
          bd.className = 'backdrop';
          bd.onclick = () => { app.classList.remove('is-mobile-open'); bd.remove(); };
          document.body.appendChild(bd);
        }
      } else {
        app.classList.toggle('is-collapsed');
        setTimeout(() => { movePill(); if (state.view === 'dashboard') render(); }, 460);
      }
    };

    // Busca + filtros
    const onSearch = debounce((v) => { state.f.q = v; state.page = 1; syncFilterUI(); bump(); render(); renderDrawer(); }, 220);
    $('#q').addEventListener('input', (e) => onSearch(e.target.value));
    // Filtros de seleção múltipla
    const msOpen = (el, open) => {
      if (open) $$('.ms.is-open').forEach((o) => o !== el && msOpen(o, false));
      el.classList.toggle('is-open', open);
      $('.ms__btn', el).setAttribute('aria-expanded', open);
      if (open) {
        const sch = $('.ms__search', el);
        sch.value = ''; filterMsOpts(el, '');
        setTimeout(() => sch.focus(), 30);
      }
    };
    FILTERS.forEach((f) => {
      const el = msEl(f.key);
      $('.ms__btn', el).onclick = () => msOpen(el, !el.classList.contains('is-open'));
      $('.ms__search', el).addEventListener('input', (e) => filterMsOpts(el, e.target.value));
      $('.ms__list', el).addEventListener('change', () => setMulti(f.key, $$('.ms__list input:checked', el).map((i) => i.value)));
      $('[data-ms="all"]', el).onclick = () => setMulti(f.key, $$('.ms__opt:not([hidden]) input', el).map((i) => i.value)
        .concat(state.f[f.key]).filter((v, i, a) => a.indexOf(v) === i));
      $('[data-ms="none"]', el).onclick = () => setMulti(f.key, []);
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); msOpen(el, false); $('.ms__btn', el).focus(); } });
    });
    document.addEventListener('mousedown', (e) => { $$('.ms.is-open').forEach((el) => { if (!el.contains(e.target)) msOpen(el, false); }); });
    $('#measure').addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (!b || b.dataset.m === state.measure) return;
      state.measure = b.dataset.m;
      renderDashboard(rangeList(filtered()));
    });
    $('#groupBy').addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]');
      if (!b) return;
      state.groupBy = b.dataset.g;
      renderDashboard(rangeList(filtered()));
    });
    $('#btnLimpar').onclick = () => {
      Object.keys(state.f).forEach((k) => (state.f[k] = Array.isArray(state.f[k]) ? [] : ''));
      $('#q').value = '';
      FILTERS.forEach((f) => syncMsLabel(f));
      syncFilterUI(); bump(); render(); renderDrawer();
    };

    // Abas / ordenação / paginação
    $$('#tabs .segmented__btn').forEach((b) => (b.onclick = () => go('ordens', b.dataset.tab)));
    $$('.table th[data-sort]').forEach((th) => (th.onclick = () => {
      const k = th.dataset.sort;
      state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : 1 };
      renderOrders(ordersList());
    }));
    $('#pager').addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      state.page = +b.dataset.p;
      renderOrders(ordersList());
      $('#view-ordens .table-wrap').scrollTop = 0;
    });

    // Linhas da tabela e cards do drawer
    document.addEventListener('click', (e) => {
      const host = e.target.closest('tr[data-id], .os-card[data-id]');
      if (!host || e.target.closest('.modal')) return;
      const act = e.target.closest('[data-act]');
      if (act?.dataset.act === 'done') { e.stopPropagation(); markDone(host.dataset.id); return; }
      openForm(host.dataset.id);
    });

    // Calendário
    $('#calPrev').onclick = () => shiftMonth(-1);
    $('#calNext').onclick = () => shiftMonth(1);
    $('#calToday').onclick = () => showMonth(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1);
    $('#btnRedistribuir').onclick = openRedistribute;
    $('#btnResetRedist').onclick = openResetRedist;
    $('#btnPdf').onclick = openReport;
    // Painel lateral do calendário
    $('#sideTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-side]'); if (!b) return; side.tab = b.dataset.side; side.limit = 60; renderSide(calList()); });
    $('#sideQ').addEventListener('input', debounce((e) => { side.q = e.target.value; side.limit = 60; renderSide(calList()); }, 180));
    $('#sideToggle').addEventListener('click', () => { side.collapsed = !side.collapsed; renderSide(calList()); });
    $('#sideList').addEventListener('click', (e) => {
      if (e.target.closest('[data-side-more]')) { side.limit += 60; renderSide(calList()); return; }
      const c = e.target.closest('.side-card');
      if (c) openForm(c.dataset.id);
    });
    const grid = $('#calGrid');
    grid.addEventListener('click', (e) => {
      const add = e.target.closest('[data-add]');
      if (add) { e.stopPropagation(); openForm(null, add.dataset.add); return; }
      const chip = e.target.closest('.chip');
      if (chip) { e.stopPropagation(); openForm(chip.dataset.id); return; }
      const day = e.target.closest('.day');
      if (day) openDay(day.dataset.day);
    });
    grid.addEventListener('keydown', (e) => { const d = e.target.closest('.day'); if (d && e.key === 'Enter') openDay(d.dataset.day); });

    $('#layer').addEventListener('click', (e) => {
      if (e.target.closest('[data-close-drawer]')) return closeDrawer();
      const add = e.target.closest('.drawer [data-add]');
      if (add) return openForm(null, add.dataset.add);
      const all = e.target.closest('[data-done-all]');
      if (all) return markDayDone(all.dataset.doneAll);
      if (e.target.closest('[data-more]')) { drawerLimit += 60; renderDrawer(); }
    });

    // Drag & drop
    document.addEventListener('dragstart', (e) => {
      const el = e.target.closest?.('[draggable][data-id]');
      if (!el) return;
      e.dataTransfer.setData('text/plain', el.dataset.id);
      e.dataTransfer.effectAllowed = 'move';
      el.classList.add('is-dragging');
    });
    document.addEventListener('dragend', (e) => e.target.classList?.remove('is-dragging'));
    grid.addEventListener('dragover', (e) => {
      const d = e.target.closest('.day');
      if (!d) return;
      e.preventDefault();
      $$('.day.is-drop').forEach((x) => x !== d && x.classList.remove('is-drop'));
      d.classList.add('is-drop');
    });
    grid.addEventListener('dragleave', (e) => { const d = e.target.closest('.day'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-drop'); });
    grid.addEventListener('drop', (e) => {
      const d = e.target.closest('.day');
      if (!d) return;
      e.preventDefault();
      d.classList.remove('is-drop');
      const id = e.dataTransfer.getData('text/plain');
      if (id) reschedule(id, d.dataset.day);
    });

    // Teclado
    document.addEventListener('keydown', (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (e.key === 'Escape') {
        const m = $$('.modal').pop();
        if (m) return m._close();
        if ($('#drawer')) return closeDrawer();
      }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openForm(null, openDayKey); }
      if (state.view === 'calendario' && !$('.modal')) {
        if (e.key === 'ArrowLeft') shiftMonth(-1);
        if (e.key === 'ArrowRight') shiftMonth(1);
      }
    });

    window.addEventListener('resize', debounce(() => { movePill(); if (state.view === 'dashboard') renderTrend(trendData()); }, 200));
  }

  function trendData() {
    const m = new Map();
    rangeList(filtered()).forEach((r) => { if (isExec(r) && r.exec) m.set(r.exec, (m.get(r.exec) || 0) + weight(r)); });
    return m;
  }

  function shiftMonth(n) {
    const d = new Date(state.cal.y, state.cal.m + n, 1);
    showMonth(d.getFullYear(), d.getMonth());
  }

  // Troca o mês do calendário. Se o período é um mês (ou não alcança o mês pedido), o período vai junto;
  // num intervalo maior, só muda o mês exibido.
  function showMonth(y, m) {
    const from = firstDay(y, m), to = lastDay(y, m), R = state.range;
    const fora = (R.from && to < R.from) || (R.to && from > R.to);
    state.cal = { y, m };
    if (monthOfRange() || fora) {
      const preset = ['mes', 'mesAnt', 'proxMes'].find((p) => presetRange(p)[0] === from) || 'custom';
      setRange(preset, from, to);
      side.limit = 60;
    }
    render(); renderDrawer();
  }

  // ---------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------
  // Vale a base mais recente: arquivo importado pelo painel ou data/ordens.js gerado depois dele.
  // Os ajustes são ligados à posição da linha: overlay.base diz a qual base pertencem. Se data/ordens.js
  // mudou, eles são religados às mesmas OS usando a cópia do arquivo anterior (IndexedDB).
  async function chooseBase() {
    const { store } = window.OSImport, file = window.OS_DATA;
    let saved = null, stats = null, semCopia = false;
    try { saved = await store.get(); } catch (err) { console.warn('Base importada indisponível', err); }
    if (saved) {
      if (overlay.base !== saved.base.geradoEm) overlay = { ...overlay, ...saved.overlay, base: saved.base.geradoEm };
      BASE = saved.base;
      if (!file || file.geradoEm <= saved.base.geradoEm) return null;
      [overlay, stats] = migrateOverlay(saved.base, file, overlay);
      BASE = file;
      persist();
      await store.del();
    } else if (file && overlay.base !== file.geradoEm) {
      let old = null;
      try { old = await store.copia(); } catch (err) { console.warn('Cópia da base indisponível', err); }
      if (old && old.geradoEm !== file.geradoEm && (!overlay.base || overlay.base === old.geradoEm)) [overlay, stats] = migrateOverlay(old, file, overlay);
      else {
        semCopia = !!overlay.base && (Object.keys(overlay.edits).length || overlay.deleted.length) > 0;
        overlay.base = file.geradoEm;
      }
      persist();
    }
    if (file) try { if (await store.copiaEm() !== file.geradoEm) await store.setCopia(file); } catch (err) { console.warn('Cópia da base não gravada', err); }
    if (semCopia) return ['Confira os agendamentos', 'A base mudou e não foi possível conferir se os ajustes seguem nas mesmas OS.', 'warn'];
    if (stats?.perdidos) return ['Base atualizada', `${fmtN(stats.perdidos)} ajustes eram de OS que não estão na base nova e saíram.`, 'warn'];
    return stats?.mantidos ? ['Base atualizada', `${fmtN(stats.mantidos)} ajustes do painel foram mantidos nas mesmas OS.`, 'ok'] : null;
  }

  async function boot() {
    hydrateIcons();
    const aviso = await chooseBase();
    try {
      loadData();
    } catch (err) {
      $('#splashMsg').textContent = 'Erro ao carregar os dados: ' + err.message;
      return;
    }
    mountMultiSelects();
    buildFilters();
    setRange('mes');
    bindEvents();
    syncFilterUI();
    render();
    setTimeout(() => { $('#splash').classList.add('is-done'); if (aviso) toast(...aviso); }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
