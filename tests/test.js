// Testy: parzystość tłumaczeń, budowa wszystkich szablonów (PL/SV/EN), kalkulatory, DOCX i XLSX
const fs = require('fs'), path = require('path'), assert = require('assert');
const S = require('../src/shared/strings.js'), Tp = require('../src/shared/templates.js'), Tl = require('../src/shared/tools.js'), C = require('../src/shared/calc.js'), R = require('../src/shared/render.js');
const DB = require('../src/main/docx-builder.js'), XB = require('../src/main/xlsx-builder.js');
const LOGO = path.join(__dirname, '..', 'assets', 'logo.png');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const co = { name: 'JR Pro Bygg AB', address: 'Bammarbodavägen 16 B, 184 91 Åkersberga', phone: '+46 73 516 45 01', email: 'info@jrpro.se', web: 'www.jrpro.se', org: '556963-4693', vat: 'SE556963469301' };
(async () => {
  const kp = Object.keys(S.D.pl).sort().join(), ks = Object.keys(S.D.sv).sort().join(), ke = Object.keys(S.D.en).sort().join();
  ok(kp === ks && ks === ke, 'klucze tłumaczeń różnią się');
  // każdy użyty klucz istnieje
  for (const f of ['templates.js', 'tools.js']) { const src = fs.readFileSync(path.join(__dirname, '../src/shared', f), 'utf8'); for (const m of src.matchAll(/\bt\('([a-z0-9_]+)'/g)) ok(m[1] in S.D.pl || m[1] === 'chk_', 'brak klucza ' + m[1]); }
  for (const f of ['xlsx-builder.js']) { const src = fs.readFileSync(path.join(__dirname, '../src/main', f), 'utf8'); for (const m of src.matchAll(/\bt\('([a-z0-9_]+)'/g)) ok(m[1] in S.D.pl, 'brak klucza (xlsx) ' + m[1]); }
  // kalkulatory
  const b = C.boq([{ desc: 'a', unit: 'm2', qty: 10, mat: 5, lab: 10 }], 10, 25); ok(Math.abs(b.net - 165) < 1e-9 && Math.abs(b.gross - 206.25) < 1e-9, 'boq');
  const r = C.rot(100000, 25, 30, 50000, 1); { const iv = C.invoice([{ qty: 100, price: 600, labour: true }, { qty: 1, price: 5000, labour: false }], 25, true, 30, 50000, 1, ''); ok(iv.labNet === 60000 && iv.rot === 22500, 'invoice ROT checkbox'); } ok(r.rot === 37500, 'rot ' + r.rot);
  ok(C.rot(300000, 25, 30, 50000, 1).rot === 50000, 'limit rot');
  const ts = C.timesheet({ month: '2026-12', employees: [{ name: 'A', rate: 300 }], hours: { '2026-12-01': [9] }, normal: 8, otMult: 1.5 }); ok(ts.cost === 2850 && ts.ot === 1, 'timesheet');
  // wszystkie szablony × języki
  const sample = {};
  for (const tpl of Tp.LIST) for (const lang of ['pl', 'sv', 'en']) {
    const d = {}; tpl.fields.forEach(f => { d[f.k] = f.defKey ? S.t(lang, f.defKey) : f.defSet ? 25 : f.type === 'bool' ? false : f.type === 'checks' ? (f.def ? f.def() : []) : f.def ? f.def() : f.type === 'rows' ? [{}] : ''; });
    Object.assign(d, { client_name: 'Test Åäö', project_name: 'Projekt', net: 100000, vat: 25, labour: 1000 });
    const bl = tpl.build(d, lang, { company: co }); ok(bl.length > 3, tpl.id);
    const html = R.render(bl, { company: co, logoSrc: '' }); ok(html.includes('Test Åäö') || tpl.id === 'minutes' || tpl.id === 'workorder' || tpl.id === 'dailyreport', 'html ' + tpl.id);
    ok(!/undefined|NaN|\[object/.test(html), 'undefined/NaN w ' + tpl.id + '/' + lang);
    const buf = await DB.toBuffer(bl, { company: co, logoPath: LOGO, t: k => S.t(lang, k) }); ok(buf.length > 5000 && buf[0] === 0x50, 'docx ' + tpl.id);
  }
  // narzędzia
  const T = lang => ({ t: k => S.t(lang, k) });
  const tools = {
    boq: { no: 'B1', date: '2026-12-25', vat: 25, markup: 10, lines: [{ desc: 'a', unit: 'm2', qty: 10, mat: 5, lab: 10 }] },
    invoice: { no: 'F1', date: '2026-12-25', due: '2027-01-24', vat: 25, rot_on: true, rot_persons: 1, lines: [{ desc: 'x', unit: 'h', qty: 10, price: 500, labour: true }] },
    timesheet: { month: '2026-12', project_name: 'p', employees: [{ name: 'A', rate: 300 }, { name: 'B', rate: 350 }], hours: { '2026-12-01': [9, 8] }, normal: 8, otMult: 1.5 },
    budget: { contract: 1000, rows: [{ cat: 'a', budget: 100, actual: 120 }] },
    gantt: { start: '2026-12-01', tasks: [{ name: 't', start: '2026-12-01', end: '2026-12-20', status: 'prog', pct: 50 }] }
  };
  for (const k of Object.keys(tools)) for (const lang of ['pl', 'sv', 'en']) {
    const res = Tl[k](tools[k], lang, { company: co, rotPct: 30, rotCap: 50000 }); const html = R.render(res.blocks, { company: co });
    ok(!/undefined|NaN|\[object/.test(html), 'undefined w narzędziu ' + k);
    const buf = await DB.toBuffer(res.blocks, { company: co, logoPath: LOGO, landscape: res.landscape }); ok(buf.length > 4000, 'docx ' + k);
    const x = await XB.build(k, tools[k], { company: co, logoPath: LOGO, t: T(lang).t }); ok(x.length > 3000, 'xlsx ' + k);
  }
  console.log('OK – ' + n + ' sprawdzeń zaliczonych');
})().catch(e => { console.error('BŁĄD:', e.message); process.exit(1); });
