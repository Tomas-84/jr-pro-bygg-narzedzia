const ExcelJS = require('exceljs');
const fs = require('fs');
const Calc = require('../shared/calc.js');
const NAVY = 'FF232733', GOLD = 'FFB5800F', TINT = 'FFF6F0E2';
const thin = { style: 'thin', color: { argb: 'FFBFBFBF' } }, BR = { top: thin, bottom: thin, left: thin, right: thin };
const num = Calc.num;

function sheetBase(wb, name, title, sub, co, logoPath, ncols, landscape) {
  const ws = wb.addWorksheet(name, { pageSetup: { orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }, views: [{ showGridLines: false }] });
  if (logoPath && fs.existsSync(logoPath)) { const id = wb.addImage({ filename: logoPath, extension: 'png' }); ws.addImage(id, { tl: { col: 0, row: 0 }, ext: { width: 105, height: 73 } }); }
  ws.getRow(1).height = 28; ws.getRow(2).height = 28; ws.getRow(3).height = 20;
  const c0 = Math.max(3, ncols - 3);
  const put = (r, v, o) => { const c = ws.getCell(r, ncols); c.value = v; c.alignment = { horizontal: 'right', vertical: 'middle' }; c.font = Object.assign({ name: 'Arial', size: 9, color: { argb: 'FF444444' } }, o); };
  put(1, co.name || 'JR Pro Bygg AB', { bold: true, size: 13, color: { argb: NAVY } });
  put(2, [co.address, [co.phone, co.email, co.web].filter(Boolean).join(' • ')].filter(Boolean).join('\n'));
  ws.getCell(2, ncols).alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
  put(3, 'Org.nr ' + (co.org || '') + ' • ' + (co.vat || ''), { size: 8, color: { argb: 'FF7A7A7A' } });
  ws.mergeCells(5, 1, 5, ncols); const t = ws.getCell(5, 1); t.value = title; t.font = { name: 'Arial', size: 18, bold: true, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; t.alignment = { vertical: 'middle', indent: 1 }; ws.getRow(5).height = 32;
  ws.mergeCells(6, 1, 6, ncols); const s = ws.getCell(6, 1); s.value = sub || ''; s.font = { name: 'Arial', size: 10, color: { argb: 'FFE8C766' } }; s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; s.alignment = { indent: 1 };
  return ws;
}
const hdr = (ws, r, labels) => labels.forEach((l, i) => { const c = ws.getCell(r, i + 1); c.value = l; c.font = { name: 'Arial', bold: true, size: 9, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = BR; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
const body = (c, o) => { o = o || {}; c.font = { name: 'Arial', size: 9, bold: o.bold, color: o.input ? { argb: 'FF0000FF' } : undefined }; c.border = BR; if (o.input) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF9D6' } }; if (o.fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TINT } }; if (o.fmt) c.numFmt = o.fmt; if (o.align) c.alignment = { horizontal: o.align, vertical: 'top', wrapText: true }; else c.alignment = { vertical: 'top', wrapText: true }; };
const kv = (ws, r, k, v) => { const a = ws.getCell(r, 1), b = ws.getCell(r, 2); a.value = k; b.value = v; body(a, { bold: true, fill: true }); body(b, { input: true }); };
const NF = '#,##0.00', NF0 = '#,##0.##';

async function build(kind, d, o) {
  o = o || {}; const co = o.company || {}; const t = o.t || (k => k);
  const wb = new ExcelJS.Workbook(); wb.creator = co.name || 'JR Pro Bygg AB';
  if (kind === 'boq') {
    const ws = sheetBase(wb, 'BOQ', t('boq_title'), t('boq_sub'), co, o.logoPath, 9, true);
    kv(ws, 8, t('boq_no'), d.no); kv(ws, 9, t('s_project'), d.project_name); kv(ws, 10, t('client_c'), d.client_name); kv(ws, 11, t('markup') + ' %', num(d.markup)); kv(ws, 12, t('vat_pct'), num(d.vat));
    ws.getCell(11, 2).numFmt = '0.##'; ws.getCell(12, 2).numFmt = '0.##';
    const H = 14; hdr(ws, H, [t('c_no'), t('c_desc'), t('c_unit'), t('c_qty'), t('mat_rate'), t('lab_rate'), t('mat_cost'), t('lab_cost'), t('c_total')]);
    const L = d.lines || []; L.forEach((l, i) => { const r = H + 1 + i; const v = [i + 1, l.desc, l.unit, num(l.qty), num(l.mat), num(l.lab)]; v.forEach((x, k) => { const c = ws.getCell(r, k + 1); c.value = x; body(c, { input: k >= 1, fmt: k >= 3 ? NF : undefined, align: k === 0 || k === 2 ? 'center' : undefined }); });
      ws.getCell(r, 7).value = { formula: `D${r}*E${r}` }; ws.getCell(r, 8).value = { formula: `D${r}*F${r}` }; ws.getCell(r, 9).value = { formula: `G${r}+H${r}` }; [7, 8, 9].forEach(k => body(ws.getCell(r, k), { fmt: NF })); });
    const a = H + 1, z = H + Math.max(1, L.length), T = z + 2;
    const rows = [[t('mat_cost'), `SUM(G${a}:G${z})`], [t('lab_cost'), `SUM(H${a}:H${z})`], [t('subtotal'), `I${T}+I${T + 1}`.replace(/I/g, 'I')], [t('markup'), `I${T + 2}*$B$11/100`], [t('total_net'), `I${T + 2}+I${T + 3}`], [t('vat_amt'), `I${T + 4}*$B$12/100`], [t('total_gross'), `I${T + 4}+I${T + 5}`]];
    rows.forEach((r, i) => { const rr = T + i; ws.mergeCells(rr, 1, rr, 8); const lb = ws.getCell(rr, 1); lb.value = r[0]; body(lb, { bold: true, fill: true, align: 'right' }); const c = ws.getCell(rr, 9); c.value = { formula: i === 0 ? `SUM(G${a}:G${z})` : i === 1 ? `SUM(H${a}:H${z})` : r[1] }; body(c, { bold: true, fmt: NF, fill: i === 4 || i === 6 }); });
    [6, 34, 8, 9, 12, 12, 13, 13, 14].forEach((w, i) => ws.getColumn(i + 1).width = w); ws.getColumn(1).width = 22;
  } else if (kind === 'invoice') {
    const ws = sheetBase(wb, 'Invoice', t('inv_title'), '', co, o.logoPath, 6, false);
    kv(ws, 8, t('inv_no_l'), d.no); kv(ws, 9, t('date'), d.date); kv(ws, 10, t('due_date'), d.due); kv(ws, 11, t('name'), d.client_name); kv(ws, 12, t('orgid'), d.client_id); kv(ws, 13, t('address'), d.client_address); kv(ws, 14, t('vat_pct'), num(d.vat));
    const H = 16; hdr(ws, H, [t('c_no'), t('c_desc'), t('c_unit'), t('c_qty'), t('c_uprice'), t('c_amount')]);
    const L = d.lines || []; L.forEach((l, i) => { const r = H + 1 + i;[i + 1, l.desc, l.unit, num(l.qty), num(l.price)].forEach((x, k) => { const c = ws.getCell(r, k + 1); c.value = x; body(c, { input: k >= 1, fmt: k >= 3 ? NF : undefined, align: k === 0 || k === 2 ? 'center' : undefined }); }); ws.getCell(r, 6).value = { formula: `D${r}*E${r}` }; body(ws.getCell(r, 6), { fmt: NF }); });
    const a = H + 1, z = H + Math.max(1, L.length), T = z + 2; const r = Calc.invoice(L, d.vat, d.rot_on, 30, 50000, d.rot_persons, d.rot_manual);
    [[t('total_net'), `SUM(F${a}:F${z})`], [t('vat_amt'), `F${T}*$B$14/100`], [t('total_gross'), `F${T}+F${T + 1}`], [t('less_rot'), r.rot], [t('amount_due'), `F${T + 2}-F${T + 3}`]].forEach((x, i) => { ws.mergeCells(T + i, 1, T + i, 5); const lb = ws.getCell(T + i, 1); lb.value = x[0]; body(lb, { bold: true, fill: true, align: 'right' }); const c = ws.getCell(T + i, 6); c.value = typeof x[1] === 'string' ? { formula: x[1] } : (d.rot_on ? x[1] : 0); body(c, { bold: true, fmt: NF, input: i === 3, fill: i === 2 || i === 4 }); });
    [22, 38, 8, 9, 14, 16].forEach((w, i) => ws.getColumn(i + 1).width = w);
    const p = T + 6; kv(ws, p, t('bankgiro'), co.bankgiro || ''); kv(ws, p + 1, t('iban'), co.iban || ''); kv(ws, p + 2, t('pay_ref'), d.no);
  } else if (kind === 'timesheet') {
    const E = d.employees || [], ts = Calc.timesheet(d), n = E.length, nc = 2 + n + 1;
    const ws = sheetBase(wb, d.month, t('ts_title'), t('ts_sub'), co, o.logoPath, Math.max(nc, 6), true);
    kv(ws, 8, t('month'), d.month); kv(ws, 9, t('s_project'), d.project_name); kv(ws, 10, t('client_c'), d.client_name); kv(ws, 11, t('normal_day'), num(d.normal)); kv(ws, 12, t('ot_mult'), num(d.otMult));
    const H = 14; hdr(ws, H, [t('date'), t('day')].concat(E.map((e, i) => e.name || t('employee') + ' ' + (i + 1))).concat([t('total_hrs')]));
    const [yy, mm] = d.month.split('-').map(Number); const dim = ts.dim;
    for (let i = 1; i <= dim; i++) { const r = H + i, key = d.month + '-' + String(i).padStart(2, '0'), dt = new Date(Date.UTC(yy, mm - 1, i)), we = dt.getUTCDay() === 0 || dt.getUTCDay() === 6;
      const c1 = ws.getCell(r, 1); c1.value = dt; c1.numFmt = 'dd.mm.yyyy'; body(c1, { align: 'center' }); const c2 = ws.getCell(r, 2); c2.value = dt; c2.numFmt = 'ddd'; body(c2, { align: 'center' });
      E.forEach((_, k) => { const c = ws.getCell(r, 3 + k); const v = ((d.hours || {})[key] || [])[k]; c.value = num(v) || null; body(c, { input: true, fmt: NF0, align: 'right' }); });
      const tc = ws.getCell(r, 3 + n); tc.value = { formula: `SUM(C${r}:${String.fromCharCode(66 + n)}${r})` }; body(tc, { bold: true, fmt: NF0, align: 'right' });
      if (we) for (let k = 1; k <= nc; k++) { if (k <= 2) ws.getCell(r, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECECEC' } }; } }
    const a = H + 1, z = H + dim, T = z + 1; const col = k => String.fromCharCode(67 + k);
    const lab = (r, txt) => { ws.mergeCells(r, 1, r, 2); const c = ws.getCell(r, 1); c.value = txt; body(c, { bold: true, fill: true }); };
    lab(T, t('total_hrs')); lab(T + 1, t('ot_hrs')); lab(T + 2, t('rate')); lab(T + 3, t('cost'));
    for (let k = 0; k <= n; k++) { const L = col(k); const c0 = ws.getCell(T, 3 + k); c0.value = { formula: `SUM(${L}${a}:${L}${z})` }; body(c0, { bold: true, fmt: NF0, fill: true });
      if (k < n) { const c1 = ws.getCell(T + 1, 3 + k); c1.value = { formula: `SUMPRODUCT((${L}${a}:${L}${z}>$B$11)*(${L}${a}:${L}${z}-$B$11))` }; body(c1, { fmt: NF0, fill: true }); const c2 = ws.getCell(T + 2, 3 + k); c2.value = num(E[k].rate); body(c2, { input: true, fmt: NF }); const c3 = ws.getCell(T + 3, 3 + k); c3.value = { formula: `(${L}${T}-${L}${T + 1})*${L}${T + 2}+${L}${T + 1}*${L}${T + 2}*$B$12` }; body(c3, { bold: true, fmt: NF, fill: true }); }
      else { const c1 = ws.getCell(T + 1, 3 + k); c1.value = { formula: `SUM(C${T + 1}:${col(k - 1)}${T + 1})` }; body(c1, { fmt: NF0, fill: true }); body(ws.getCell(T + 2, 3 + k), {}); const c3 = ws.getCell(T + 3, 3 + k); c3.value = { formula: `SUM(C${T + 3}:${col(k - 1)}${T + 3})` }; body(c3, { bold: true, fmt: NF, fill: true }); } }
    ws.getColumn(1).width = 22; ws.getColumn(2).width = 12; for (let k = 0; k <= n; k++) ws.getColumn(3 + k).width = 15; ws.views = [{ showGridLines: false, state: 'frozen', ySplit: H }];
  } else if (kind === 'budget') {
    const ws = sheetBase(wb, 'Budget', t('bva_title'), t('bva_sub'), co, o.logoPath, 5, false);
    kv(ws, 8, t('s_project'), d.project_name); kv(ws, 9, t('site_mgr'), d.manager); kv(ws, 10, t('contract_value'), num(d.contract)); ws.getCell(10, 2).numFmt = NF;
    const H = 12; hdr(ws, H, [t('category'), t('budget'), t('actual'), t('variance'), t('pct_used')]);
    const R = d.rows || []; R.forEach((x, i) => { const r = H + 1 + i; const c1 = ws.getCell(r, 1); c1.value = x.cat; body(c1, { input: true }); const c2 = ws.getCell(r, 2); c2.value = num(x.budget); body(c2, { input: true, fmt: NF }); const c3 = ws.getCell(r, 3); c3.value = num(x.actual); body(c3, { input: true, fmt: NF }); const c4 = ws.getCell(r, 4); c4.value = { formula: `B${r}-C${r}` }; body(c4, { fmt: NF }); const c5 = ws.getCell(r, 5); c5.value = { formula: `IF(B${r}=0,"",C${r}/B${r})` }; body(c5, { fmt: '0%' }); });
    const a = H + 1, z = H + Math.max(1, R.length), T = z + 1;
    const tl = ws.getCell(T, 1); tl.value = t('total'); body(tl, { bold: true, fill: true });
    ['B', 'C'].forEach((L, i) => { const c = ws.getCell(T, 2 + i); c.value = { formula: `SUM(${L}${a}:${L}${z})` }; body(c, { bold: true, fill: true, fmt: NF }); });
    const c4 = ws.getCell(T, 4); c4.value = { formula: `B${T}-C${T}` }; body(c4, { bold: true, fill: true, fmt: NF }); const c5 = ws.getCell(T, 5); c5.value = { formula: `IF(B${T}=0,"",C${T}/B${T})` }; body(c5, { bold: true, fill: true, fmt: '0%' });
    const m = ws.getCell(T + 2, 1); m.value = t('margin_fc'); body(m, { bold: true, fill: true }); const mv = ws.getCell(T + 2, 2); mv.value = { formula: `B10-C${T}` }; body(mv, { bold: true, fmt: NF });
    ws.addConditionalFormatting({ ref: `D${a}:D${T}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: [0], style: { font: { color: { argb: 'FFC00000' }, bold: true } } }] });
    [34, 18, 18, 18, 12].forEach((w, i) => ws.getColumn(i + 1).width = w);
  } else if (kind === 'gantt') {
    const g = Calc.gantt(d.tasks, d.start); const nw = g.cols.length, nc = 8 + nw;
    const ws = sheetBase(wb, 'Gantt', t('gantt_title'), t('gantt_sub'), co, o.logoPath, Math.max(nc, 9), true);
    kv(ws, 8, t('s_project'), d.project_name); kv(ws, 9, t('site_mgr'), d.manager);
    const H = 11; hdr(ws, H, [t('c_no'), t('task'), t('resp'), t('start_date'), t('finish_date'), t('days'), t('status'), t('pct_done')].concat(g.cols.map(c => c.slice(8, 10) + '.' + c.slice(5, 7))));
    const st = { not: 'st_not', prog: 'st_prog', done: 'st_done', delay: 'st_delay' };
    g.rows.forEach((x, i) => { const r = H + 1 + i;[i + 1, x.name, x.resp, x.start, x.end, x.days, t(st[x.status] || 'st_not'), (x.pct || 0) / 100].forEach((v, k) => { const c = ws.getCell(r, k + 1); c.value = v; body(c, { fmt: k === 7 ? '0%' : undefined, align: k === 0 || k === 5 ? 'center' : undefined }); });
      x.active.forEach((a, k) => { const c = ws.getCell(r, 9 + k); c.border = BR; if (a) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } }; }); });
    [5, 30, 14, 12, 12, 6, 12, 8].forEach((w, i) => ws.getColumn(i + 1).width = w); for (let k = 0; k < nw; k++) ws.getColumn(9 + k).width = 4.2;
    ws.getRow(H).height = 30; for (let k = 0; k < nw; k++) ws.getCell(H, 9 + k).alignment = { textRotation: 90, horizontal: 'center' };
  } else throw new Error('Unknown xlsx kind: ' + kind);
  return wb.xlsx.writeBuffer();
}
module.exports = { build };
