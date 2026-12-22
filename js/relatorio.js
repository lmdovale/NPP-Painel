/* Relatório do calendário em PDF, gerado no navegador (sem bibliotecas).
   Página 1: resumo + calendário do mês. Demais páginas: OS por dia. */
(() => {
  'use strict';
  // Larguras da Helvetica (normal e negrito), códigos 32–255 do Windows-1252, em 1/1000 do corpo
  const WIDTHS = [[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,750,556,278,222,556,333,1000,556,556,333,1000,667,333,1000,278,611,278,278,222,222,333,333,350,556,1000,333,1000,500,333,944,278,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,0,737,552,400,549,333,333,333,576,537,333,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,549,611,556,556,556,556,500,556,500], [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,750,556,278,278,556,500,1000,556,556,333,1000,667,333,1000,278,611,278,278,278,278,500,500,350,556,1000,333,1000,556,333,944,278,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,0,737,552,400,549,333,333,333,576,556,333,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,549,611,611,611,611,611,556,611,556]];
  const CP = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142,
    '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
  const code = (ch) => { const c = ch.codePointAt(0); return (c >= 32 && c < 127) || (c >= 160 && c < 256) ? c : CP[ch] || (c < 32 ? 32 : 63); };
  const codes = (s) => Array.from(String(s ?? '').normalize('NFC'), code);
  const width = (s, size, bold) => codes(s).reduce((a, c) => a + WIDTHS[bold ? 1 : 0][c - 32], 0) * size / 1000;
  function fit(s, max, size, bold) {
    s = String(s ?? '');
    if (width(s, size, bold) <= max) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (width(s.slice(0, m).trimEnd() + '…', size, bold) <= max) lo = m; else hi = m - 1; }
    return s.slice(0, lo).trimEnd() + '…';
  }
  function wrap(s, max, size, bold) {
    const out = []; let line = '';
    for (const w of String(s).split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (line && width(t, size, bold) > max) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
    return out.map((l) => fit(l, max, size, bold));
  }

  // ---------------- Escritor de PDF (A4 paisagem, origem no canto superior esquerdo) ----------------
  const PW = 842, PH = 595;
  const n2 = (v) => String(Math.round(v * 100) / 100);
  const rgb = (hex) => [1, 3, 5].map((i) => n2(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
  function createPdf() {
    const pages = []; let ops;
    const api = {
      addPage() { ops = []; pages.push(ops); },
      onPage(i) { ops = pages[i]; },
      get count() { return pages.length; },
      rect(x, y, w, h, fill, stroke, lw = 0.6) {
        ops.push(`${fill ? rgb(fill) + ' rg ' : ''}${stroke ? rgb(stroke) + ' RG ' + lw + ' w ' : ''}${n2(x)} ${n2(PH - y - h)} ${n2(w)} ${n2(h)} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
      },
      // y = linha de base; align: l | r | c
      text(s, x, y, { size = 8, bold = false, color = '#14241B', align = 'l', max } = {}) {
        if (max) s = fit(s, max, size, bold);
        const w = align === 'l' ? 0 : width(s, size, bold);
        const hex = codes(s).map((c) => c.toString(16).padStart(2, '0')).join('');
        ops.push(`BT ${rgb(color)} rg /${bold ? 'F2' : 'F1'} ${size} Tf ${n2(x - (align === 'r' ? w : align === 'c' ? w / 2 : 0))} ${n2(PH - y)} Td <${hex}> Tj ET`);
      },
      async blob(title) {
        const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
        const add = (b) => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
        const obj = (n, ...body) => { offs[n] = len; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
        const u16 = (s) => 'FEFF' + Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('');
        add('%PDF-1.4\n%\u00e2\u00e3\n');
        obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(pt-BR)/ViewerPreferences<</DisplayDocTitle true>>>>');
        obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]>>`);
        obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
        obj(4, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
        obj(5, `<</Title<${u16(title)}>/Creator<${u16('NPP - Painel de Ordens de Serviço')}>>>`);
        for (let i = 0; i < pages.length; i++) {
          const z = new Uint8Array(await new Response(new Blob([pages[i].join('\n')]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
          obj(6 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`);
          obj(7 + i * 2, `<</Length ${z.length}/Filter/FlateDecode>>\nstream\n`, z, '\nendstream');
        }
        const at = len, n = 6 + pages.length * 2;
        add(`xref\n0 ${n}\n0000000000 65535 f \n${offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${at}\n%%EOF\n`);
        return new Blob(parts, { type: 'application/pdf' });
      },
    };
    return api;
  }

  // ---------------- Relatório ----------------
  const C = { dark: '#004A24', green: '#00843D', amber: '#9A6A00', red: '#D7263D', ink: '#14241B', mid: '#5B6B62', line: '#D5DDD8', soft: '#F3FAF5', out: '#F6F8F7', white: '#FFFFFF' };
  const M = 28, W = PW - M * 2, BOTTOM = PH - 30;
  const fmt = (v, d = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: d });
  const COLS = [ // [título, largura, campo, alinhamento]
    ['OS', 88, 'os'], ['Alimentador', 58, 'alim'], ['Região', 104, 'regiao'], ['Defeito', 226, 'desc'], ['Qtd', 38, 'qtd', 'r'], ['HH', 34, 'hh', 'r'],
    ['Recurso', 66, 'recurso'], ['Turma', 70, 'turma'], ['Prazo', 50, 'prazo'], ['Situação', 52, 'sit'],
  ];

  /* d: { titulo, mes, geradoEm, fonte, filtros:[texto], situacao, kpis:[[rotulo, valor, cor]], semanas:[[{dia, fora, hoje, n, exec, pend, late, serv}]],
          dias:[{ titulo, resumo, itens:[{os, alim, regiao, desc, qtd, hh, recurso, turma, prazo, sit, cor}] }] } */
  function report(d) {
    const pdf = createPdf();
    pdf.addPage();
    pdf.rect(0, 0, PW, 58, C.dark);
    pdf.rect(0, 58, PW, 3, '#8DC63F');
    pdf.text(d.titulo, M, 28, { size: 18, bold: true, color: C.white });
    pdf.text('NPP - Núcleo de Produção e Produtividade', M, 45, { size: 9.5, color: '#D9F0E2' });
    pdf.text(`Gerado em ${d.geradoEm}`, PW - M, 28, { size: 9, color: C.white, align: 'r' });
    pdf.text(`Base: ${d.fonte}`, PW - M, 45, { size: 8, color: '#D9F0E2', align: 'r', max: 500 });

    let y = 76;
    pdf.text('Filtros aplicados', M, y, { size: 8.5, bold: true, color: C.dark });
    for (const f of d.filtros) for (const l of wrap(f, W - 84, 8.5)) { pdf.text(l, M + 84, y, { size: 8.5 }); y += 11.5; }
    y += 1;

    const kw = (W - 8 * (d.kpis.length - 1)) / d.kpis.length;
    d.kpis.forEach(([label, value, color], i) => {
      const x = M + i * (kw + 8);
      pdf.rect(x, y, kw, 36, C.soft, C.line);
      pdf.text(value, x + 8, y + 17, { size: 14, bold: true, color: C[color] || C.ink, max: kw - 12 });
      pdf.text(label, x + 8, y + 29, { size: 7.5, color: C.mid, max: kw - 12 });
    });
    y += 45;

    const cw = W / 7;
    pdf.rect(M, y, W, 17, C.green);
    ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].forEach((w, i) => pdf.text(w, M + cw * i + cw / 2, y + 11.5, { size: 8.5, bold: true, color: C.white, align: 'c' }));
    y += 17;
    const ch = Math.min(82, (BOTTOM - 4 - y) / d.semanas.length);
    d.semanas.forEach((sem, r) => sem.forEach((c, i) => {
      const x = M + cw * i, t = y + ch * r;
      pdf.rect(x, t, cw, ch, c.fora ? C.out : c.n ? C.soft : C.white, C.line);
      if (c.fora) { pdf.text(String(c.dia), x + 6, t + 12, { size: 9, color: '#A9B5AE' }); return; }
      if (c.hoje) pdf.rect(x + 1, t + 1, cw - 2, ch - 2, null, C.green, 1.6);
      pdf.text(String(c.dia), x + 6, t + 13, { size: 10.5, bold: true });
      if (!c.n) return;
      pdf.text(`${fmt(c.n)} OS`, x + cw - 6, t + 13, { size: 10.5, bold: true, color: C.dark, align: 'r' });
      const lines = [[c.exec, c.exec === 1 ? 'executada' : 'executadas', C.green], [c.pend, c.pend === 1 ? 'pendente' : 'pendentes', C.amber], [c.late, c.late === 1 ? 'atrasada' : 'atrasadas', C.red]].filter((l) => l[0]);
      lines.forEach(([v, l, color], k) => { pdf.rect(x + 6, t + 19.5 + k * 10, 4.5, 4.5, color); pdf.text(`${fmt(v)} ${l}`, x + 14, t + 24.5 + k * 10, { size: 8, color }); });
      if (24.5 + lines.length * 10 < ch) pdf.text(`${fmt(c.serv, 1)} serviços`, x + 6, t + ch - 5, { size: 7.5, color: C.mid, max: cw - 12 });
    }));

    if (d.dias.length) {
      const RH = 12.5;
      const newPage = () => {
        pdf.addPage();
        pdf.rect(0, 0, PW, 26, C.dark);
        pdf.text(`${d.titulo} · OS por dia`, M, 17, { size: 10, bold: true, color: C.white });
        y = 40;
      };
      const dayHead = (dia, cont) => {
        pdf.rect(M, y, W, 17, '#E6F5EC');
        pdf.rect(M, y, 3, 17, C.green);
        pdf.text(dia.titulo + (cont ? ' (continuação)' : ''), M + 9, y + 11.8, { size: 9.5, bold: true, color: C.dark });
        pdf.text(dia.resumo, PW - M - 6, y + 11.8, { size: 8, color: C.ink, align: 'r' });
        y += 17;
        let x = M;
        for (const [t, w, , al] of COLS) { pdf.text(t, al ? x + w - 5 : x + 4, y + 9.5, { size: 7.5, bold: true, color: C.mid, align: al || 'l' }); x += w; }
        y += 13;
        pdf.rect(M, y, W, 0.6, C.line);
      };
      newPage();
      for (const dia of d.dias) {
        if (y + 30 + RH * Math.min(3, dia.itens.length) > BOTTOM) newPage();
        dayHead(dia);
        dia.itens.forEach((it, k) => {
          if (y + RH > BOTTOM) { newPage(); dayHead(dia, true); }
          if (k % 2) pdf.rect(M, y + 0.6, W, RH, '#F7FAF8');
          let x = M;
          for (const [, w, f, al] of COLS) {
            const sit = f === 'sit';
            pdf.text(it[f], al ? x + w - 5 : x + 4, y + 9, { size: 7.5, align: al || 'l', max: w - 7, bold: sit, color: sit ? C[it.cor] : C.ink });
            x += w;
          }
          y += RH;
        });
        y += 10;
      }
    }
    for (let i = 0; i < pdf.count; i++) {
      pdf.onPage(i);
      pdf.text(`Situação incluída: ${d.situacao}`, M, PH - 14, { size: 7.5, color: C.mid });
      pdf.text(`Página ${i + 1} de ${pdf.count}`, PW - M, PH - 14, { size: 7.5, color: C.mid, align: 'r' });
    }
    return { blob: () => pdf.blob(d.titulo), pages: pdf.count };
  }
  window.OSRelatorio = { report };
})();
