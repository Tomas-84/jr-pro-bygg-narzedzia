(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Render = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const NAVY = '#232733', GOLD = '#B5800F', TINT = '#F6F0E2';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nl = s => esc(s).replace(/\n/g, '<br>');
  const CSS = `
  .jr-doc{font-family:Arial,Helvetica,sans-serif;font-size:10pt;color:#222;line-height:1.35}
  .jr-doc *{box-sizing:border-box}
  .jr-doc .dh{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid ${GOLD};padding-bottom:8px;margin-bottom:14px}
  .jr-doc .dh img{height:62px}
  .jr-doc .dh .co{text-align:right;font-size:8.5pt;color:#444;line-height:1.4}
  .jr-doc .dh .co b{font-size:11.5pt;color:${NAVY}}
  .jr-doc .dh .co .reg{color:#7A7A7A;font-size:7.5pt}
  .jr-doc .titlebar{display:flex;margin-bottom:10px;width:100%}
  .jr-doc .titlebar .tl{background:${NAVY};color:#fff;padding:12px 16px;flex:1;min-width:0}
  .jr-doc .titlebar h1{margin:0;font-size:19pt;letter-spacing:.3px;color:#fff;font-weight:bold;text-transform:uppercase}
  .jr-doc .titlebar .sub{color:#E8C766;font-size:10pt;margin-top:2px;min-height:12px}
  .jr-doc .titlebar .tm{background:${TINT};padding:10px 14px;flex:0 0 36%;min-width:0;font-size:8.5pt;display:flex;flex-direction:column;justify-content:center;gap:3px}
  .jr-doc .titlebar .tm b{color:${NAVY}}
  .jr-doc h2{font-size:11.5pt;color:${NAVY};border-bottom:2px solid ${GOLD};padding-bottom:3px;margin:16px 0 8px;break-after:avoid}
  .jr-doc h2 .n{color:${GOLD}}
  .jr-doc p{margin:0 0 6px}
  .jr-doc p.multi{white-space:pre-wrap}
  .jr-doc .note{font-size:8pt;color:#7A7A7A;font-style:italic;margin:4px 0 6px}
  .jr-doc table{border-collapse:collapse;width:100%;margin:0 0 6px}
  .jr-doc td,.jr-doc th{border:1px solid #BFBFBF;padding:4px 6px;vertical-align:top;font-size:9.2pt}
  .jr-doc th{background:${NAVY};color:#fff;font-size:8.6pt;text-align:left}
  .jr-doc td.l{background:${TINT};color:${NAVY};font-weight:bold;font-size:8.8pt;width:23%}
  .jr-doc .kv1 td.l{width:30%}
  .jr-doc tr{break-inside:avoid}
  .jr-doc .r{text-align:right}.jr-doc .c{text-align:center}
  .jr-doc td.foot{background:${TINT};font-weight:bold}
  .jr-doc tr.shade td{background:#ECECEC}
  .jr-doc .neg{color:#C00000;font-weight:bold}
  .jr-doc .money td{font-size:9.4pt}
  .jr-doc .money td.v{text-align:right;width:34%;white-space:nowrap}
  .jr-doc .money tr.hi td{background:${TINT};font-weight:bold}
  .jr-doc ul{margin:0 0 6px;padding-left:18px}
  .jr-doc li{margin-bottom:2px}
  .jr-doc li::marker{color:${GOLD}}
  .jr-doc .checks{display:grid;gap:4px 14px;margin:2px 0 8px}
  .jr-doc .checks div{font-size:9.4pt}
  .jr-doc .box{border:1px solid #BFBFBF;padding:8px 10px;min-height:40px;margin-bottom:6px}
  .jr-doc .box p{margin:0 0 4px}
  .jr-doc .sig td{height:30px}
  .jr-doc .sig tr.hd td{background:${TINT};font-weight:bold;color:${NAVY};height:auto}
  .jr-doc .sig td.sl{width:13%;background:#fff;color:${NAVY};font-weight:bold;font-size:8.6pt}
  .jr-doc .sig tr.t1 td{height:52px}
  .jr-doc .lines div{line-height:1.5}
  .jr-doc .lines div.b{font-weight:bold}
  .jr-doc table.cmp td,.jr-doc table.cmp th{padding:0 5px;font-size:7.8pt;line-height:1.25}
  .jr-doc table.g td,.jr-doc table.g th{padding:2px 3px;font-size:7.6pt}
  .jr-doc table.g td.wk{width:15px;padding:0}
  .jr-doc table.g td.on{background:${GOLD}}
  .jr-doc table.g th.wk{font-size:6.2pt;writing-mode:vertical-rl;transform:rotate(180deg);padding:3px 0;text-align:center;width:15px}
  `;
  function render(blocks, o) {
    o = o || {}; const co = o.company || {}; let hn = 0; const out = [];
    if (o.header !== false) {
      out.push('<div class="dh">' + (o.logoSrc ? '<img src="' + esc(o.logoSrc) + '">' : '<div></div>') + '<div class="co"><b>' + esc(co.name || 'JR Pro Bygg AB') + '</b><br>' + esc(co.address || '') + '<br>' + esc([co.phone, co.email, co.web].filter(Boolean).join('  •  ')) + '<br><span class="reg">' + esc(o.orgLabel || 'Org. no.') + ': ' + esc(co.org || '') + '  •  ' + esc(o.vatLabel || 'VAT no.') + ': ' + esc(co.vat || '') + '</span></div></div>');
    }
    (blocks || []).forEach(b => {
      if (!b) return;
      switch (b.type) {
        case 'title':
          out.push('<div class="titlebar"><div class="tl"><h1>' + esc(b.title) + '</h1><div class="sub">' + esc(b.sub || '') + '</div></div><div class="tm">' + (b.meta || []).map(m => '<div><b>' + esc(m[0]) + ':</b> ' + esc(m[1] || '__________') + '</div>').join('') + '</div></div>'); break;
        case 'h': hn += b.plain ? 0 : 1; out.push('<h2>' + (b.plain ? '' : '<span class="n">' + hn + '.</span> ') + esc(b.text) + '</h2>'); break;
        case 'p': if (b.text !== '' && b.text != null) out.push('<p' + (b.multi ? ' class="multi"' : '') + ' style="' + (b.align === 'r' ? 'text-align:right;' : '') + (b.bold ? 'font-weight:bold;' : '') + '">' + nl(b.text) + '</p>'); break;
        case 'note': out.push('<div class="note">' + nl(b.text) + '</div>'); break;
        case 'spacer': out.push('<div style="height:' + (b.h || 8) + 'px"></div>'); break;
        case 'lines': out.push('<div class="lines">' + (b.items || []).map((x, i) => '<div' + (b.bold1 && i === 0 ? ' class="b"' : '') + '>' + esc(x) + '</div>').join('') + '</div>'); break;
        case 'kv': {
          const rows = b.rows || [];
          if (b.cols === 2) {
            let h = '<table>'; for (let i = 0; i < rows.length; i += 2) { const a = rows[i], c = rows[i + 1]; h += '<tr><td class="l">' + esc(a[0]) + '</td><td>' + nl(a[1]) + '</td><td class="l">' + (c ? esc(c[0]) : '') + '</td><td>' + (c ? nl(c[1]) : '') + '</td></tr>'; } out.push(h + '</table>');
          } else out.push('<table class="kv1">' + rows.map(r => '<tr><td class="l">' + esc(r[0]) + '</td><td>' + nl(r[1]) + '</td></tr>').join('') + '</table>');
          break; }
        case 'table': {
          const al = i => (b.align && b.align[i] === 'r') ? 'r' : (b.align && b.align[i] === 'c') ? 'c' : '';
          let h = '<table' + (b.compact ? ' class="cmp"' : '') + '><tr>' + b.head.map((x, i) => '<th class="' + al(i) + '" style="width:' + (b.widths ? b.widths[i] : 100 / b.head.length) + '%">' + esc(x) + '</th>').join('') + '</tr>';
          (b.rows || []).forEach((r, ri) => { h += '<tr' + (b.shade && b.shade[ri] ? ' class="shade"' : '') + '>' + r.map((c, i) => '<td class="' + al(i) + '">' + nl(c) + '</td>').join('') + '</tr>'; });
          if (!(b.rows || []).length) h += '<tr>' + b.head.map(() => '<td>&nbsp;</td>').join('') + '</tr>';
          (b.foot || []).forEach(fr => { let ci = 0; h += '<tr>' + fr.map(c => { const span = (c && c.span) || 1, txt = (c && c.text != null) ? c.text : c; const cls = 'foot ' + al(ci) + ((b.negCol === ci && String(txt).trim().startsWith('-')) ? ' neg' : ''); const s = '<td class="' + cls + '" colspan="' + span + '">' + nl(txt) + '</td>'; ci += span; return s; }).join('') + '</tr>'; });
          if (b.negCol != null) h = h.replace(/<td class="( ?r?)">(-[\d\s.,]+)<\/td>/g, (m0, a, v) => m0);
          out.push(h + '</table>'); break; }
        case 'money': out.push('<table class="money">' + (b.rows || []).map(r => '<tr class="' + (r[2] ? 'hi' : '') + '"><td>' + esc(r[0]) + '</td><td class="v">' + esc(r[1]) + '</td></tr>').join('') + '</table>'); break;
        case 'bullets': out.push('<ul>' + (b.items || []).map(x => '<li>' + nl(x) + '</li>').join('') + '</ul>'); break;
        case 'checks': out.push('<div class="checks" style="grid-template-columns:repeat(' + (b.cols || 2) + ',1fr)">' + (b.items || []).map(i => '<div>' + (i.on ? '☒' : '☐') + '&nbsp; ' + esc(i.text) + '</div>').join('') + '</div>'); break;
        case 'box': out.push('<div class="box">' + ((b.paras || []).length ? b.paras.map(p => '<p>' + nl(p) + '</p>').join('') : '&nbsp;') + '</div>'); break;
        case 'sig': out.push('<table class="sig"><tr class="hd"><td colspan="2">' + esc(b.left) + '</td><td colspan="2">' + esc(b.right) + '</td></tr>' + b.labels.map((l, i) => '<tr class="' + (i === 0 ? 't1' : '') + '"><td class="sl">' + esc(l) + '</td><td></td><td class="sl">' + esc(l) + '</td><td></td></tr>').join('') + '</table>'); break;
        case 'gantt': {
          let h = '<table class="g"><tr>' + b.labels.map(l => '<th>' + esc(l) + '</th>').join('') + b.weekLabels.map(w => '<th class="wk">' + esc(w) + '</th>').join('') + '</tr>';
          b.rows.forEach(r => { h += '<tr><td class="c">' + esc(r.no) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.resp) + '</td><td>' + esc(r.start) + '</td><td>' + esc(r.end) + '</td><td class="c">' + esc(r.days) + '</td><td' + (r.delay ? ' class="neg"' : '') + '>' + esc(r.status) + '</td><td class="r">' + esc(r.pct) + '</td>' + r.active.map(a => '<td class="wk' + (a ? ' on' : '') + '"></td>').join('') + '</tr>'; });
          out.push(h + '</table>'); break; }
      }
    });
    return '<style>' + CSS + '</style><div class="jr-doc">' + out.join('') + '</div>';
  }
  return { render, CSS, esc, NAVY, GOLD, TINT };
});
