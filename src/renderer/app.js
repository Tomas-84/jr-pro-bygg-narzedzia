(function () {
'use strict';
const api = window.api, S = window.Strings, C = window.Calc, TP = window.Templates, TB = window.ToolBlocks, R = window.Render;
const $ = (s, el) => (el || document).querySelector(s);
const UIS = window.UI || { en: {}, sv: {} };
let UILANG = 'pl';
const MISS = (window.__miss = new Set());
const U = s => { if (UILANG === 'pl' || typeof s !== 'string') return s; const v = UIS[UILANG] && UIS[UILANG][s]; if (v == null) { if (s.trim() && !/^[\d\s.,:;()\-–—+×%/*#]+$/.test(s)) MISS.add(s); return s; } return v; };
const LOC = () => ({ pl: 'pl-PL', sv: 'sv-SE', en: 'en-GB' })[UILANG];
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'title' || k === 'placeholder') e.setAttribute(k, U(v)); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  kids.flat().forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(U(String(c)))); });
  return e;
}
let ST = null, LOGO = '';
let toastT;
function toast(msg, err) { const t = $('#toast'); t.textContent = U(msg); t.className = 'show' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', err ? 6000 : 3500); }
const today = TP.todayIso;
const LANGS = [['pl', 'Polski'], ['sv', 'Svenska'], ['en', 'English']];
const CAT_OF = { quotation: 'oferty', contract: 'umowy', subcontract: 'umowy', changeorder: 'umowy', handover: 'raporty', letter: 'pisma', reminder: 'pisma', minutes: 'raporty', workorder: 'raporty', dailyreport: 'raporty', boq: 'kosztorysy', invoice: 'faktury', timesheet: 'czas', budget: 'budzety', gantt: 'harmonogramy' };
const GROUPS = [['Umowy i zmiany', ['contract', 'subcontract', 'changeorder', 'handover']], ['Oferty', ['quotation']], ['Pisma', ['letter', 'reminder']], ['Protokoły i raporty', ['minutes', 'workorder', 'dailyreport']]];

// ---------- definicje narzędzi (formularze) ----------
const F = (k, label, type, o) => Object.assign({ k, label, type: type || 'text' }, o || {});
const TOOLS = {
  boq: { id: 'boq', icon: '🧮', title: 'Kosztorys / BOQ', desc: 'Pozycje, materiał i robocizna, narzut, VAT – eksport PDF / Word / Excel', xlsx: true, numbered: true,
    fields: [F('no', 'Nr kosztorysu', 'text', { g: 'Dokument', numbered: true }), F('date', 'Data', 'date', { g: 'Dokument', def: today }), F('project_name', 'Projekt', 'text', { g: 'Dokument' }), F('client_name', 'Klient', 'text', { g: 'Dokument' }),
      F('markup', 'Narzut / marża %', 'number', { g: 'Dokument', def: () => 10 }), F('vat', 'VAT %', 'number', { g: 'Dokument', defSet: 'vat' }),
      F('lines', 'Pozycje', 'rows', { g: 'Pozycje', full: true, cols: [{ k: 'desc', label: 'Opis', w: 34, type: 'textarea' }, { k: 'unit', label: 'Jedn.', w: 8 }, { k: 'qty', label: 'Ilość', type: 'number', w: 10 }, { k: 'mat', label: 'Materiał/jedn.', type: 'number', w: 14 }, { k: 'lab', label: 'Robocizna/jedn.', type: 'number', w: 14 }], def: () => [{ desc: '', unit: 'm2', qty: 1, mat: 0, lab: 0 }] })],
    totals(d) { const b = C.boq(d.lines, d.markup, d.vat); return [['Materiały', b.mat], ['Robocizna', b.lab], ['Narzut', b.markup], ['Razem netto', b.net, 1], ['VAT', b.vat], ['Razem brutto', b.gross, 1]]; } },
  invoice: { id: 'invoice', icon: '🧾', title: 'Faktura', desc: 'Faktura z ROT, numeracją i danymi płatności – PDF / Word / Excel', xlsx: true,
    fields: [F('no', 'Nr faktury', 'text', { g: 'Faktura', numbered: true }), F('date', 'Data wystawienia', 'date', { g: 'Faktura', def: today }), F('due', 'Termin płatności', 'date', { g: 'Faktura', def: () => TP.plusDays(today(), 30) }), F('terms', 'Warunki płatności', 'text', { g: 'Faktura', def: () => '30 dagar netto' }), F('project_ref', 'Projekt / odniesienie', 'text', { g: 'Faktura' }),
      F('client_name', 'Nazwa klienta', 'text', { g: 'Klient' }), F('client_id', 'Nr org. / personnummer', 'text', { g: 'Klient' }), F('client_address', 'Adres', 'text', { g: 'Klient' }), F('client_email', 'E-mail', 'text', { g: 'Klient' }),
      F('vat', 'VAT %', 'number', { g: 'Rozliczenie', defSet: 'vat' }), F('rot_on', 'Odliczenie ROT', 'bool', { g: 'Rozliczenie' }), F('rot_persons', 'Liczba osób w ROT', 'number', { g: 'Rozliczenie', def: () => 1 }), F('rot_manual', 'ROT – kwota ręczna (puste = automat)', 'number', { g: 'Rozliczenie' }),
      F('lines', 'Pozycje faktury', 'rows', { g: 'Pozycje', full: true, cols: [{ k: 'desc', label: 'Opis', w: 38, type: 'textarea' }, { k: 'unit', label: 'Jedn.', w: 8 }, { k: 'qty', label: 'Ilość', type: 'number', w: 10 }, { k: 'price', label: 'Cena jedn.', type: 'number', w: 14 }, { k: 'labour', label: 'Robocizna (ROT)', type: 'bool', w: 12 }], def: () => [{ desc: '', unit: 'h', qty: 1, price: 0, labour: true }] })],
    totals(d) { const r = C.invoice(d.lines, d.vat, d.rot_on, ST.settings.defaults.rotPct, ST.settings.defaults.rotCap, d.rot_persons, d.rot_manual); return [['Razem netto', r.net], ['VAT', r.vat], ['Brutto', r.gross, 1]].concat(d.rot_on ? [['ROT', -r.rot]] : []).concat([['Do zapłaty', r.payable, 1]]); } },
  timesheet: { id: 'timesheet', icon: '🕒', title: 'Ewidencja czasu pracy', desc: 'Miesięczny arkusz projektu z datami i wieloma pracownikami; nadgodziny i koszt', xlsx: true, custom: 'timesheet' },
  budget: { id: 'budget', icon: '📊', title: 'Budżet vs rzeczywistość', desc: 'Koszty planowane i poniesione, odchylenia i prognoza marży', xlsx: true,
    fields: [F('date', 'Data', 'date', { g: 'Projekt', def: today }), F('project_name', 'Projekt', 'text', { g: 'Projekt' }), F('manager', 'Kierownik', 'text', { g: 'Projekt' }), F('contract', 'Wartość kontraktu (netto)', 'number', { g: 'Projekt', def: () => 0 }),
      F('rows', 'Kategorie kosztów', 'rows', { g: 'Koszty', full: true, cols: [{ k: 'cat', label: 'Kategoria', w: 40 }, { k: 'budget', label: 'Budżet', type: 'number', w: 20 }, { k: 'actual', label: 'Rzeczywiste', type: 'number', w: 20 }], defLang: true, def: lang => ['materials', 'labour', 'subs', 'equipment', 'other'].map(k => ({ cat: S.t(lang, k), budget: 0, actual: 0 })) })],
    totals(d) { const r = C.budget(d.rows, d.contract); return [['Budżet', r.budget], ['Rzeczywiste', r.actual], ['Odchylenie', r.variance, 1], ['Prognoza marży', r.margin, 1]]; } },
  gantt: { id: 'gantt', icon: '📅', title: 'Harmonogram (Gantt)', desc: 'Zadania z terminami i wykres Gantta w tygodniach', xlsx: true,
    fields: [F('date', 'Data', 'date', { g: 'Projekt', def: today }), F('project_name', 'Projekt', 'text', { g: 'Projekt' }), F('manager', 'Kierownik', 'text', { g: 'Projekt' }), F('start', 'Początek osi czasu', 'date', { g: 'Projekt', def: today }),
      F('tasks', 'Zadania', 'rows', { g: 'Zadania', full: true, cols: [{ k: 'name', label: 'Zadanie', w: 26 }, { k: 'resp', label: 'Odpowiedzialny', w: 14 }, { k: 'start', label: 'Start', type: 'date', w: 15 }, { k: 'end', label: 'Koniec', type: 'date', w: 15 }, { k: 'status', label: 'Status', type: 'select', opts: [['not', 'Nie rozpoczęte'], ['prog', 'W toku'], ['done', 'Zakończone'], ['delay', 'Opóźnione']], w: 14 }, { k: 'pct', label: '%', type: 'number', w: 7 }], def: () => [{ name: '', status: 'not', pct: 0 }] })] }
};
const TOOL_LIST = ['boq', 'invoice', 'timesheet', 'budget', 'gantt'].map(k => TOOLS[k]);

// ---------- stan edytora ----------
let DOC = null, previewT, peeked = null;
function cfgNow() { const s = ST.settings; return { company: s.company, rotPct: s.defaults.rotPct, rotCap: s.defaults.rotCap, invoiceNote: s.defaults.invoiceNote }; }
function fieldDefault(f, lang) {
  if (f.defKey) return S.t(lang, f.defKey);
  if (f.defSet) return ST.settings.defaults[f.defSet];
  if (f.type === 'bool') return f.def ? f.def() : false;
  if (f.type === 'checks') return f.def ? f.def() : [];
  if (f.def) return f.def(lang);
  return f.type === 'rows' ? [{}] : '';
}
function fieldsOf(kind) { return TP.T[kind] ? TP.T[kind].fields : (TOOLS[kind] ? (TOOLS[kind].fields || []) : []); }
function newDoc(kind, lang, preset) {
  const dl = ST.settings.defaults.docLang; lang = lang || (dl && dl !== 'auto' ? dl : UILANG);
  const data = {}; fieldsOf(kind).forEach(f => data[f.k] = fieldDefault(f, lang));
  if (kind === 'timesheet') Object.assign(data, { month: today().slice(0, 7), project_name: '', client_name: '', employees: [{ name: '', rate: 0 }, { name: '', rate: 0 }], hours: {}, normal: ST.settings.defaults.normalHours, otMult: ST.settings.defaults.otMult });
  if (preset) Object.assign(data, preset);
  DOC = { kind, lang, data, touched: new Set(Object.keys(preset || {})), id: null };
  peeked = null;
}
function buildBlocks() {
  const k = DOC.kind;
  if (TP.T[k]) return { blocks: TP.T[k].build(DOC.data, DOC.lang, cfgNow()), landscape: false };
  const r = TB[k](DOC.data, DOC.lang, cfgNow()); return { blocks: r.blocks, landscape: !!r.landscape };
}
function refreshPreview(now) {
  clearTimeout(previewT);
  const run = () => {
    const box = $('#paper'); if (!box) return; const sc = box.parentElement.scrollTop;
    try { const { blocks } = buildBlocks(); const t = key => S.t(DOC.lang, key);
      box.innerHTML = R.render(blocks, { company: ST.settings.company, logoSrc: LOGO, orgLabel: t('orgnr'), vatLabel: t('vat_l') }); }
    catch (e) { box.textContent = U('Błąd podglądu: ') + e.message; console.error(e); }
    box.parentElement.scrollTop = sc; updateTotals();
  };
  now ? run() : previewT = setTimeout(run, 150);
}
function updateTotals() {
  const el = $('#totals'); if (!el) return; const t = TOOLS[DOC.kind]; if (!t || !t.totals) return;
  const nf = n => TP.fmtNum(n, UILANG, 2) + ' SEK'; el.innerHTML = ''; t.totals(DOC.data).forEach(r => el.append(h('div', { class: r[2] ? 'b' : '' }, h('span', {}, r[0]), h('span', {}, nf(r[1])))));
}

// ---------- kontrolki ----------
function setVal(f, v) { DOC.data[f.k] = v; DOC.touched.add(f.k); refreshPreview(); }
function input(f, get, set, type) {
  const t = type || f.type;
  if (t === 'textarea') return h('textarea', { rows: f.rows || 4, value: get() ?? '', oninput: e => set(e.target.value) });
  if (t === 'select') return h('select', { onchange: e => set(e.target.value) }, (f.opts || []).map(o => { const op = h('option', { value: o[0] }, o[1]); if (String(get()) === String(o[0])) op.selected = true; return op; }));
  if (t === 'bool') return h('input', { type: 'checkbox', checked: !!get() || null, onchange: e => set(e.target.checked) });
  if (t === 'number') return h('input', { type: 'number', step: 'any', value: get() ?? '', oninput: e => set(e.target.value === '' ? '' : Number(e.target.value)) });
  if (t === 'date') return h('input', { type: 'date', value: get() ?? '', oninput: e => set(e.target.value) });
  return h('input', { type: 'text', value: get() ?? '', oninput: e => set(e.target.value) });
}
function fieldEl(f) {
  const d = DOC.data;
  if (f.type === 'bool') return h('label', { class: 'chk full' }, input(f, () => d[f.k], v => setVal(f, v)), h('span', {}, f.label));
  if (f.type === 'checks') return h('div', { class: 'full' }, h('div', { class: 'f' }, h('b', { style: 'font-size:12px;color:#555' }, f.label)), f.opts.map(o => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: (d[f.k] || []).includes(o[0]) || null, onchange: e => { const s = new Set(d[f.k] || []); e.target.checked ? s.add(o[0]) : s.delete(o[0]); setVal(f, [...s]); } }), h('span', {}, o[1]))));
  if (f.type === 'rows') return rowsEl(f);
  return h('label', { class: 'f' + (f.full ? ' full' : '') }, h('span', {}, f.label), input(f, () => d[f.k], v => setVal(f, v)));
}
function rowsEl(f) {
  const wrap = h('div', { class: 'full' }), d = DOC.data;
  const draw = () => {
    wrap.innerHTML = ''; wrap.append(h('div', { class: 'f' }, h('b', { style: 'font-size:12px;color:#555' }, f.label)));
    const tb = h('table', { class: 'rows' }, h('tr', {}, f.cols.map(c => h('th', { style: 'width:' + c.w + '%' }, c.label)), h('th', {}, '')));
    (d[f.k] || []).forEach((row, i) => tb.append(h('tr', {}, f.cols.map(c => h('td', {}, input(c, () => row[c.k], v => { row[c.k] = v; DOC.touched.add(f.k); refreshPreview(); }, c.type))), h('td', {}, h('button', { class: 'sm del', title: 'Usuń wiersz', onclick: () => { d[f.k].splice(i, 1); if (!d[f.k].length) d[f.k].push({}); draw(); refreshPreview(); } }, '✕')))));
    wrap.append(tb, h('button', { class: 'sm', onclick: () => { const nr = {}; const last = (d[f.k] || []).slice(-1)[0]; f.cols.forEach(c => { if (c.type === 'bool') nr[c.k] = last ? !!last[c.k] : false; else if (c.k === 'unit' && last) nr[c.k] = last[c.k]; }); d[f.k].push(nr); draw(); refreshPreview(); } }, '＋ Dodaj wiersz'));
  };
  draw(); return wrap;
}
function formEl() {
  const box = h('div', {}); const fields = fieldsOf(DOC.kind); const groups = [];
  fields.forEach(f => { let g = groups.find(x => x.n === f.g); if (!g) groups.push(g = { n: f.g || '', fs: [] }); g.fs.push(f); });
  groups.forEach(g => {
    const fs = h('div', { class: 'row2' }, g.fs.map(fieldEl));
    if (g.n === 'Klient / Zamawiający' || g.n === 'Klient') box.append(h('div', { class: 'fg' }, h('fieldset', {}, h('legend', {}, g.n), clientPicker(), fs)));
    else if (g.n === 'Projekt' && fields.some(f => f.k === 'site_address')) box.append(h('div', { class: 'fg' }, h('fieldset', {}, h('legend', {}, g.n), projectPicker(), fs)));
    else box.append(h('div', { class: 'fg' }, h('fieldset', {}, h('legend', {}, g.n), fs)));
  });
  return box;
}
let CLIENTS = [], PROJECTS = [];
function clientPicker() {
  if (!CLIENTS.length) return null;
  return h('label', { class: 'f', style: 'margin-bottom:8px;display:block' }, h('span', {}, 'Wstaw z rejestru klientów'), h('select', { onchange: e => { const c = CLIENTS[e.target.value]; if (!c) return; Object.assign(DOC.data, { client_name: c.name, client_id: c.id, client_address: c.address, client_phone: c.phone, client_email: c.email }); ['client_name', 'client_id', 'client_address', 'client_phone', 'client_email'].forEach(k => DOC.touched.add(k)); renderEditor(); } }, h('option', { value: '' }, '— wybierz —'), CLIENTS.map((c, i) => h('option', { value: i }, c.name))));
}
function projectPicker() {
  if (!PROJECTS.length) return null;
  return h('label', { class: 'f', style: 'margin-bottom:8px;display:block' }, h('span', {}, 'Wstaw z rejestru projektów'), h('select', { onchange: e => { const p = PROJECTS[e.target.value]; if (!p) return; Object.assign(DOC.data, { project_name: p.name, site_address: p.address, property: p.property }); ['project_name', 'site_address', 'property'].forEach(k => DOC.touched.add(k)); if (p.client) { const c = CLIENTS.find(x => x.name === p.client); if (c) Object.assign(DOC.data, { client_name: c.name, client_id: c.id, client_address: c.address, client_phone: c.phone, client_email: c.email }); } renderEditor(); } }, h('option', { value: '' }, '— wybierz —'), PROJECTS.map((p, i) => h('option', { value: i }, p.name))));
}

// ---------- ewidencja czasu: własny edytor ----------
function timesheetForm() {
  const d = DOC.data, box = h('div', {});
  const meta = h('div', { class: 'fg' }, h('fieldset', {}, h('legend', {}, 'Projekt i miesiąc'), h('div', { class: 'row2' },
    h('label', { class: 'f' }, h('span', {}, 'Miesiąc'), h('input', { type: 'month', value: d.month, oninput: e => { if (e.target.value) { d.month = e.target.value; grid(); refreshPreview(); } } })),
    h('label', { class: 'f' }, h('span', {}, 'Projekt'), input({}, () => d.project_name, v => { d.project_name = v; refreshPreview(); }, 'text')),
    h('label', { class: 'f' }, h('span', {}, 'Klient'), input({}, () => d.client_name, v => { d.client_name = v; refreshPreview(); }, 'text')),
    h('label', { class: 'f' }, h('span', {}, 'Norma dzienna (godz.)'), input({}, () => d.normal, v => { d.normal = v; refreshPreview(); }, 'number')),
    h('label', { class: 'f' }, h('span', {}, 'Mnożnik nadgodzin'), input({}, () => d.otMult, v => { d.otMult = v; refreshPreview(); }, 'number')))));
  const empBox = h('div', { class: 'fg' }), gridBox = h('div', { class: 'fg' });
  const emps = () => { empBox.innerHTML = ''; const fs = h('fieldset', {}, h('legend', {}, 'Pracownicy (stawka SEK/h)'));
    d.employees.forEach((e, i) => fs.append(h('div', { class: 'row2', style: 'margin-bottom:6px;grid-template-columns:1fr 110px 36px' }, input({}, () => e.name, v => { e.name = v; grid(true); refreshPreview(); }, 'text'), input({}, () => e.rate, v => { e.rate = v; refreshPreview(); }, 'number'), h('button', { class: 'sm del', onclick: () => { d.employees.splice(i, 1); Object.keys(d.hours).forEach(k => d.hours[k].splice(i, 1)); emps(); grid(); refreshPreview(); } }, '✕'))));
    fs.append(h('button', { class: 'sm', onclick: () => { if (d.employees.length >= 12) return toast('Maksymalnie 12 pracowników', true); d.employees.push({ name: '', rate: 0 }); emps(); grid(); refreshPreview(); } }, '＋ Dodaj pracownika')); empBox.append(fs); };
  const grid = (headerOnly) => { gridBox.innerHTML = ''; const [yy, mm] = d.month.split('-').map(Number), dim = C.daysInMonth(d.month); const wd = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'].map(U);
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Data'), d.employees.map((e, i) => h('th', {}, e.name || U('Pracownik ') + (i + 1)))));
    for (let i = 1; i <= dim; i++) { const key = d.month + '-' + String(i).padStart(2, '0'), dow = new Date(yy, mm - 1, i).getDay();
      t.append(h('tr', { class: dow === 0 || dow === 6 ? 'we' : '' }, h('td', { class: 'd' }, String(i).padStart(2, '0') + ' ' + wd[dow]), d.employees.map((e, k) => h('td', {}, h('input', { type: 'number', step: 'any', min: 0, max: 24, value: ((d.hours[key] || [])[k]) ?? '', oninput: ev => { const a = d.hours[key] || (d.hours[key] = []); a[k] = ev.target.value === '' ? '' : Number(ev.target.value); refreshPreview(); } }))))); }
    gridBox.append(h('fieldset', {}, h('legend', {}, 'Godziny w dniach'), h('div', { class: 'tsgrid' }, t))); };
  emps(); grid(); box.append(meta, empBox, gridBox); return box;
}

// ---------- widok edytora ----------
function renderEditor() {
  const kind = DOC.kind, tpl = TP.T[kind], tool = TOOLS[kind];
  const title = tpl ? tpl.title : tool.title;
  const main = $('#main'); main.innerHTML = '';
  const langSel = h('select', { style: 'width:auto', onchange: e => changeLang(e.target.value) }, LANGS.map(l => { const o = h('option', { value: l[0] }, U('Język dokumentu: ') + l[1]); if (l[0] === DOC.lang) o.selected = true; return o; }));
  const formats = tpl ? [['pdf', 'PDF'], ['docx', 'Word']] : [['pdf', 'PDF'], ['docx', 'Word']].concat(tool.xlsx ? [['xlsx', 'Excel']] : []);
  const exportBtns = formats.map(f => h('button', { class: f[0] === 'pdf' ? 'pri' : '', onclick: ev => doExport([f[0]], ev.target) }, '⬇ ' + f[1]));
  exportBtns.push(h('button', { onclick: ev => doExport(formats.map(f => f[0]), ev.target) }, 'Wszystkie formaty'));
  const toolbar = h('div', { class: 'toolbar' }, h('button', { onclick: () => navigate(tpl ? 'docs' : 'tools') }, '← Wróć'), langSel, h('span', { class: 'sp' }), h('button', { onclick: saveDraft }, '💾 Zapisz roboczą'), h('button', { onclick: loadDraftDialog }, '📂 Wczytaj roboczą'), exportBtns);
  const extra = [];
  if (kind === 'boq') extra.push(h('button', { onclick: boqToQuote }, '➜ Utwórz ofertę z tego kosztorysu'));
  main.append(h('h1', {}, (tpl ? tpl.icon : tool.icon) + ' ', title), h('div', { class: 'sub' }, tpl ? tpl.desc : tool.desc), toolbar);
  if (tpl && ['contract', 'subcontract', 'changeorder', 'reminder'].includes(kind)) main.append(h('div', { class: 'note' }, '⚠ Wzór ma charakter roboczy i nie stanowi porady prawnej. Przed użyciem w obrocie zalecana jest weryfikacja przez prawnika (w szczególności warunki ogólne, kary, odsetki i opłaty).'));
  const form = h('div', { class: 'formcol' }, kind === 'timesheet' ? timesheetForm() : formEl(), tool && tool.totals ? [h('h3', {}, 'Podsumowanie'), h('div', { class: 'totals', id: 'totals' })] : null, extra);
  const prev = h('div', { class: 'previewcol' }, h('div', { class: 'paper', id: 'paper' }));
  main.append(h('div', { class: 'ed' }, form, prev));
  refreshPreview(true);
  if (!DOC.data.no && fieldsOf(kind).some(f => f.numbered) && !DOC.id) api.peekNumber(kind).then(n => { peeked = n; if (!DOC.data.no) { DOC.data.no = n; renderEditor(); } });
}
function changeLang(lang) {
  DOC.lang = lang; fieldsOf(DOC.kind).forEach(f => { if (f.defKey && !DOC.touched.has(f.k)) DOC.data[f.k] = S.t(lang, f.defKey); if (f.defLang && !DOC.touched.has(f.k)) DOC.data[f.k] = fieldDefault(f, lang); });
  renderEditor();
}
function titleOf() { const d = DOC.data; let t; try { const b = buildBlocks().blocks.find(x => x && x.type === 'title'); t = b && b.title; } catch (e) { } t = t || (TP.T[DOC.kind] ? TP.T[DOC.kind].title : TOOLS[DOC.kind].title); return [d.no, t, d.client_name || d.project_name || d.sub_name].filter(Boolean).join(' – '); }
async function saveDraft() { try { const id = await api.save(DOC.kind, { id: DOC.id, title: titleOf(), lang: DOC.lang, data: DOC.data, touched: [...DOC.touched] }); DOC.id = id; toast('Zapisano wersję roboczą'); } catch (e) { toast(U('Błąd zapisu: ') + e.message, true); } }
async function loadDraftDialog() {
  const list = await api.list(DOC.kind); const main = $('#main');
  const dlg = h('div', { class: 'panel', style: 'position:fixed;inset:12% 20%;z-index:9;overflow:auto;box-shadow:0 8px 40px rgba(0,0,0,.4)' }, h('h3', {}, 'Zapisane wersje robocze'),
    list.length ? h('table', { class: 'list' }, h('tr', {}, h('th', {}, 'Nazwa'), h('th', {}, 'Zapisano'), h('th', {}, '')), list.map(it => h('tr', {}, h('td', {}, it.title), h('td', {}, new Date(it.savedAt).toLocaleString(LOC())), h('td', {}, h('button', { class: 'sm', onclick: async () => { const j = await api.load(DOC.kind, it.id); if (j) { DOC.data = j.data; DOC.lang = j.lang || DOC.lang; DOC.touched = new Set(j.touched || []); DOC.id = it.id; dlg.remove(); renderEditor(); toast('Wczytano'); } } }, 'Wczytaj'), ' ', h('button', { class: 'sm del', onclick: async () => { if (confirm(U('Usunąć wersję roboczą?'))) { await api.remove(DOC.kind, it.id); dlg.remove(); loadDraftDialog(); } } }, 'Usuń'))))) : h('div', { class: 'empty' }, 'Brak zapisanych wersji roboczych.'),
    h('div', { style: 'margin-top:10px' }, h('button', { onclick: () => dlg.remove() }, 'Zamknij')));
  document.body.append(dlg);
}
async function doExport(fmts, btn) {
  const all = [...document.querySelectorAll('.toolbar button')]; all.forEach(b => b.disabled = true);
  try {
    const nf = fieldsOf(DOC.kind).find(f => f.numbered);
    if (nf && DOC.data.no && DOC.data.no === peeked) { DOC.data.no = await api.nextNumber(DOC.kind); peeked = null; $('#main input') && refreshPreview(true); }
    const title = titleOf();
    const files = await api.exportDoc({ kind: DOC.kind, category: CAT_OF[DOC.kind], data: JSON.parse(JSON.stringify(DOC.data)), lang: DOC.lang, formats: fmts, title, name: title, meta: { no: DOC.data.no } });
    await api.save(DOC.kind, { id: DOC.id, title, lang: DOC.lang, data: DOC.data, touched: [...DOC.touched] }).then(id => DOC.id = id).catch(() => { });
    toast(U('Zapisano: ') + files.map(f => f.split(/[\\/]/).pop()).join(', '));
    showSaved(files);
  } catch (e) { toast(U('Błąd eksportu: ') + (e.message || e), true); console.error(e); }
  all.forEach(b => b.disabled = false);
}
function showSaved(files) {
  const old = $('#saved'); if (old) old.remove();
  const box = h('div', { id: 'saved', class: 'panel', style: 'position:fixed;left:250px;bottom:16px;z-index:8;box-shadow:0 4px 20px rgba(0,0,0,.25);max-width:560px' }, h('b', {}, 'Zapisane pliki:'), files.map(f => h('div', { style: 'margin-top:4px;display:flex;gap:6px;align-items:center' }, h('span', { style: 'flex:1;word-break:break-all;font-size:12px' }, f), h('button', { class: 'sm', onclick: () => api.openPath(f) }, 'Otwórz'), h('button', { class: 'sm', onclick: () => api.showPath(f) }, 'Pokaż w folderze'))), h('div', { style: 'margin-top:6px;text-align:right' }, h('button', { class: 'sm', onclick: () => box.remove() }, 'Zamknij')));
  document.body.append(box); setTimeout(() => box.isConnected && box.remove(), 30000);
}
function boqToQuote() {
  const b = DOC.data; const lang = DOC.lang;
  const lines = (b.lines || []).filter(l => String(l.desc || '').trim()).map(l => ({ desc: l.desc, unit: l.unit, qty: l.qty, mat: l.mat, lab: l.lab }));
  newDoc('quotation', lang, { project_name: b.project_name, client_name: b.client_name, lines: lines.length ? lines : [{}], markup: b.markup, vat: b.vat, show_prices: false });
  go('doc'); toast('Utworzono ofertę z pozycji kosztorysu');
}

// ---------- widoki ----------
const NAV = [['home', '🏠', 'Pulpit'], ['_g1', 'Dokumenty'], ['docs', '📑', 'Wzory umów i pism'], ['tools', '🧮', 'Narzędzia'], ['_g2', 'Rejestry'], ['clients', '👥', 'Klienci'], ['projects', '🏗️', 'Projekty'], ['_g3', 'Ustawienia'], ['calc', '🔢', 'Kalkulator VAT / ROT'], ['settings', '⚙️', 'Firma i ustawienia']];
let VIEW = 'home';
function drawNav() { const n = $('#nav'); n.innerHTML = ''; NAV.forEach(i => { if (i[0].startsWith('_')) n.append(h('div', { class: 'grp' }, i[1])); else n.append(h('a', { class: i[0] === VIEW || (VIEW === 'doc' && ((TP.T[DOC.kind] && i[0] === 'docs') || (TOOLS[DOC.kind] && i[0] === 'tools'))) ? 'on' : '', onclick: () => navigate(i[0]) }, i[1], ' ', i[2])); }); }
function navigate(v) { if (v === 'docs' || v === 'tools' || v === 'home' || v === 'clients' || v === 'projects' || v === 'calc' || v === 'settings') go(v); }
async function go(v) { VIEW = v; drawNav(); if (v !== 'doc') { CLIENTS = await api.list('klienci'); PROJECTS = await api.list('projekty'); } else { CLIENTS = await api.list('klienci'); PROJECTS = await api.list('projekty'); }
  ({ home: viewHome, docs: viewDocs, tools: viewTools, clients: viewClients, projects: viewProjects, calc: viewCalc, settings: viewSettings, doc: renderEditor })[v](); drawNav(); $('#main').scrollTop = 0; }
function openKind(kind) { newDoc(kind); go('doc'); }
function viewHome() {
  const main = $('#main'); main.innerHTML = '';
  main.append(h('h1', {}, 'JR PRO Bygg – Narzędzia, wzory umów i pism'), h('div', { class: 'sub' }, U('Wybierz dokument lub narzędzie. Pliki zapisują się w: ') + ST.outDir));
  main.append(h('h3', {}, 'Szybki start'), h('div', { class: 'cards' }, ['quotation', 'contract', 'letter', 'invoice', 'timesheet', 'boq'].map(k => { const t = TP.T[k] || TOOLS[k]; return h('div', { class: 'card', onclick: () => openKind(k) }, h('div', { class: 'ic' }, t.icon), h('b', {}, t.title), h('span', {}, t.desc)); })));
  const hist = h('div', {}); main.append(h('h3', {}, 'Ostatnio wygenerowane'), hist);
  api.history().then(list => { if (!list.length) { hist.append(h('div', { class: 'empty' }, 'Brak wygenerowanych dokumentów.')); return; }
    hist.append(h('table', { class: 'list' }, h('tr', {}, h('th', {}, 'Data'), h('th', {}, 'Dokument'), h('th', {}, 'Pliki')), list.slice(0, 12).map(e => h('tr', {}, h('td', {}, new Date(e.at).toLocaleString(LOC())), h('td', {}, e.title), h('td', {}, e.files.map(f => h('button', { class: 'sm', style: 'margin-right:4px', title: f, onclick: () => api.openPath(f) }, f.split('.').pop().toUpperCase())))))), h('div', { style: 'margin-top:8px' }, h('button', { onclick: () => api.openFolder('out') }, '📁 Otwórz folder z dokumentami'))); });
}
function viewDocs() {
  const main = $('#main'); main.innerHTML = ''; main.append(h('h1', {}, 'Wzory umów i pism'), h('div', { class: 'sub' }, 'Każdy dokument można wygenerować po polsku, szwedzku lub angielsku (PDF i Word) z logo i danymi firmy.'));
  GROUPS.forEach(g => main.append(h('h3', {}, g[0]), h('div', { class: 'cards' }, g[1].map(k => { const t = TP.T[k]; return h('div', { class: 'card', onclick: () => openKind(k) }, h('div', { class: 'ic' }, t.icon), h('b', {}, t.title), h('span', {}, t.desc)); }))));
}
function viewTools() { const main = $('#main'); main.innerHTML = ''; main.append(h('h1', {}, 'Narzędzia'), h('div', { class: 'sub' }, 'Kalkulacje i arkusze z eksportem do PDF, Worda i Excela.'), h('div', { class: 'cards' }, TOOL_LIST.map(t => h('div', { class: 'card', onclick: () => openKind(t.id) }, h('div', { class: 'ic' }, t.icon), h('b', {}, t.title), h('span', {}, t.desc))))); }

function registry(kind, title, fields, view) {
  const main = $('#main'); main.innerHTML = ''; const list = kind === 'klienci' ? CLIENTS : PROJECTS;
  main.append(h('h1', {}, title));
  const form = h('div', { class: 'panel' }), tbl = h('div', {}); let edit = -1; const cur = {};
  const draw = () => { form.innerHTML = ''; form.append(h('div', { class: 'row2' }, fields.map(f => h('label', { class: 'f' + (f.full ? ' full' : '') }, h('span', {}, f.label), f.opts ? h('select', { onchange: e => cur[f.k] = e.target.value }, h('option', { value: '' }, '—'), f.opts().map(o => { const op = h('option', { value: o }, o); if (cur[f.k] === o) op.selected = true; return op; })) : h('input', { type: 'text', value: cur[f.k] || '', oninput: e => cur[f.k] = e.target.value })))),
    h('div', { style: 'margin-top:10px' }, h('button', { class: 'pri', onclick: async () => { if (!String(cur.name || '').trim()) return toast('Podaj nazwę', true); const l = list.slice(); if (edit >= 0) l[edit] = Object.assign({}, cur); else l.push(Object.assign({}, cur)); await api.save(kind, l); toast('Zapisano'); view(); } }, edit >= 0 ? 'Zapisz zmiany' : 'Dodaj'), edit >= 0 ? h('button', { onclick: () => { edit = -1; Object.keys(cur).forEach(k => delete cur[k]); draw(); } }, 'Anuluj') : null));
    tbl.innerHTML = ''; tbl.append(list.length ? h('table', { class: 'list' }, h('tr', {}, fields.slice(0, 4).map(f => h('th', {}, f.label)), h('th', {}, '')), list.map((c, i) => h('tr', {}, fields.slice(0, 4).map(f => h('td', {}, c[f.k] || '')), h('td', {}, h('button', { class: 'sm', onclick: () => { edit = i; Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, c); draw(); window.scrollTo(0, 0); $('#main').scrollTop = 0; } }, 'Edytuj'), ' ', h('button', { class: 'sm del', onclick: async () => { if (confirm(U('Usunąć wpis?'))) { const l = list.slice(); l.splice(i, 1); await api.save(kind, l); view(); } } }, 'Usuń'))))) : h('div', { class: 'empty' }, 'Brak wpisów.')); };
  draw(); main.append(form, tbl);
}
function viewClients() { registry('klienci', '👥 Rejestr klientów', [F('name', 'Nazwa / imię i nazwisko'), F('id', 'Nr org. / personnummer'), F('address', 'Adres'), F('phone', 'Telefon'), F('email', 'E-mail'), F('notes', 'Uwagi', 'text', { full: true })], async () => { CLIENTS = await api.list('klienci'); viewClients(); }); }
function viewProjects() { registry('projekty', '🏗️ Rejestr projektów', [F('name', 'Nazwa projektu'), F('client', 'Klient', 'text', { opts: () => CLIENTS.map(c => c.name) }), F('address', 'Adres budowy'), F('property', 'Oznaczenie nieruchomości'), F('notes', 'Uwagi', 'text', { full: true })], async () => { PROJECTS = await api.list('projekty'); viewProjects(); }); }

function viewCalc() {
  const main = $('#main'); main.innerHTML = ''; main.append(h('h1', {}, '🔢 Kalkulator VAT / ROT / marży'), h('div', { class: 'sub' }, 'Szybkie wyliczenia pomocnicze (nie tworzą dokumentu).'));
  const D = ST.settings.defaults; const s = { net: 100000, vat: D.vat, lab: 40000, rotPct: D.rotPct, cap: D.rotCap, persons: 1, cost: 70000, price: 100000 };
  const out1 = h('div', { class: 'totals' }), out2 = h('div', { class: 'totals' });
  const nf = n => TP.fmtNum(n, UILANG, 2) + ' SEK';
  const redraw = () => { const vat = s.net * s.vat / 100, gross = s.net + vat; const r = C.rot(s.lab, s.vat, s.rotPct, s.cap, s.persons);
    out1.innerHTML = ''; [['Netto', s.net], ['VAT', vat], ['Brutto', gross, 1], ['Robocizna brutto', r.labGross], ['Odliczenie ROT (po limicie)', r.rot], ['Do zapłaty przez klienta', gross - r.rot, 1]].forEach(x => out1.append(h('div', { class: x[2] ? 'b' : '' }, h('span', {}, x[0]), h('span', {}, nf(x[1])))));
    const m = s.price - s.cost; out2.innerHTML = ''; [['Zysk', m], ['Marża (% ceny)', null, 0, s.price ? (m / s.price * 100).toFixed(1) + ' %' : '–'], ['Narzut (% kosztu)', null, 0, s.cost ? (m / s.cost * 100).toFixed(1) + ' %' : '–']].forEach(x => out2.append(h('div', {}, h('span', {}, x[0]), h('span', {}, x[3] != null ? x[3] : nf(x[1])))));
  };
  const n = (label, k) => h('label', { class: 'f' }, h('span', {}, label), h('input', { type: 'number', step: 'any', value: s[k], oninput: e => { s[k] = Number(e.target.value) || 0; redraw(); } }));
  main.append(h('div', { class: 'calc' }, h('div', { class: 'panel' }, h('h3', {}, 'VAT i odliczenie ROT'), n('Kwota netto (SEK)', 'net'), n('VAT %', 'vat'), n('Robocizna netto (SEK)', 'lab'), n('ROT % robocizny brutto', 'rotPct'), n('Limit ROT na osobę / rok (SEK)', 'cap'), n('Liczba osób', 'persons'), out1), h('div', { class: 'panel' }, h('h3', {}, 'Marża i narzut'), n('Koszt (SEK)', 'cost'), n('Cena sprzedaży (SEK)', 'price'), out2)));
  redraw();
}
function viewSettings() {
  const main = $('#main'); main.innerHTML = ''; const s = JSON.parse(JSON.stringify(ST.settings));
  main.append(h('h1', {}, '⚙️ Firma i ustawienia'), h('div', { class: 'sub' }, 'Dane firmy trafiają do nagłówka każdego dokumentu.'));
  const f = (grp, k, label, type) => h('label', { class: 'f' }, h('span', {}, label), h('input', { type: type || 'text', step: 'any', value: s[grp][k] ?? '', oninput: e => s[grp][k] = type === 'number' ? Number(e.target.value) : e.target.value }));
  main.append(h('div', { class: 'panel' }, h('h3', {}, 'Dane firmy'), h('div', { class: 'row2' }, f('company', 'name', 'Nazwa firmy'), f('company', 'org', 'Nr organizacyjny'), f('company', 'address', 'Adres'), f('company', 'vat', 'Nr VAT'), f('company', 'phone', 'Telefon'), f('company', 'email', 'E-mail'), f('company', 'web', 'Strona WWW'), h('span'), f('company', 'bankgiro', 'Bankgiro'), f('company', 'iban', 'IBAN / BIC'))),
    h('div', { class: 'panel' }, h('h3', {}, 'Wartości domyślne'), h('div', { class: 'row2' }, f('defaults', 'vat', 'VAT %', 'number'), f('defaults', 'rotPct', 'ROT % (robocizna brutto)', 'number'), f('defaults', 'rotCap', 'Limit ROT na osobę / rok (SEK)', 'number'), f('defaults', 'normalHours', 'Norma dzienna (godz.)', 'number'), f('defaults', 'otMult', 'Mnożnik nadgodzin', 'number'),
      h('label', { class: 'f' }, h('span', {}, 'Język interfejsu'), h('select', { onchange: e => s.defaults.uiLang = e.target.value }, [['pl', 'Polski'], ['en', 'English'], ['sv', 'Svenska']].map(l => { const o = h('option', { value: l[0] }, l[1]); if ((s.defaults.uiLang || 'pl') === l[0]) o.selected = true; return o; }))), h('label', { class: 'f' }, h('span', {}, 'Domyślny język dokumentów'), h('select', { onchange: e => s.defaults.docLang = e.target.value }, [['auto', 'Zgodny z językiem interfejsu']].concat(LANGS).map(l => { const o = h('option', { value: l[0] }, l[1]); if ((s.defaults.docLang || 'auto') === l[0]) o.selected = true; return o; }))), h('label', { class: 'f full' }, h('span', {}, 'Dodatkowa uwaga na fakturze (opcjonalnie)'), h('input', { type: 'text', value: s.defaults.invoiceNote || '', oninput: e => s.defaults.invoiceNote = e.target.value })))),
    h('div', { class: 'panel' }, h('h3', {}, 'Folder danych'), h('div', {}, 'Folder główny: ', h('b', {}, ST.root)), h('div', { style: 'margin-top:8px;display:flex;gap:8px' }, h('button', { onclick: async () => { const r = await api.chooseRoot(); if (r) { ST = await api.getState(); toast('Zmieniono folder główny'); viewSettings(); } } }, 'Zmień folder…'), h('button', { onclick: () => api.openFolder('root') }, 'Otwórz folder'))),
    h('div', { class: 'panel' }, h('h3', {}, 'Kopia zapasowa'), h('div', { class: 'sub', style: 'margin-bottom:8px' }, 'Pakuje dokumenty, ustawienia, klientów i projekty do jednego pliku ZIP (np. dla biura księgowego lub na dysk zewnętrzny).'),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [[false, 'Utwórz kopię zapasową'], [true, 'Utwórz kopię w innym miejscu…']].map(x => h('button', { onclick: async ev => { const b = ev.target; b.disabled = true; try { const r = await api.backup(x[0]); if (r) { toast(U('Kopia zapisana: ') + r.path + ' (' + r.files + ' ' + U('plików') + ')'); showSaved([r.path]); } } catch (e) { toast(U('Błąd kopii: ') + e.message, true); } b.disabled = false; } }, x[1])))),
    h('button', { class: 'pri', onclick: async () => { ST.settings = await api.saveSettings(s); UILANG = ST.settings.defaults.uiLang || 'pl'; drawSideFoot(); toast('Ustawienia zapisane'); viewSettings(); } }, 'Zapisz ustawienia'));
}

function drawSideFoot() {
  const f = $('#sidefoot'); f.innerHTML = '';
  const sel = h('select', { style: 'width:100%;margin-bottom:6px;background:#2f3445;color:#fff;border-color:#3a3f52', onchange: async e => { UILANG = e.target.value; document.documentElement.lang = UILANG; ST.settings = await api.saveSettings({ defaults: { uiLang: UILANG } }); drawSideFoot(); if (VIEW === 'doc') renderEditor(); else go(VIEW); } }, [['pl', 'Polski'], ['en', 'English'], ['sv', 'Svenska']].map(l => { const o = h('option', { value: l[0] }, l[1]); if (l[0] === UILANG) o.selected = true; return o; }));
  f.append(sel, h('div', {}, 'v' + ST.version + ' • ' + (ST.platform === 'darwin' ? 'macOS' : 'Windows')));
}
async function init() {
  ST = await api.getState(); LOGO = await api.logoDataUri(); $('#logo').src = LOGO; UILANG = ST.settings.defaults.uiLang || 'pl'; document.documentElement.lang = UILANG;
  drawSideFoot();
  api.onUpdate(u => { const b = h('div', { class: 'panel', style: 'position:fixed;top:12px;right:16px;z-index:20;box-shadow:0 4px 20px rgba(0,0,0,.3);border-left:4px solid var(--gold)' }, h('b', {}, 'Dostępna nowa wersja: '), u.version, ' ', u.canInstall ? h('button', { class: 'pri sm', onclick: async () => { b.textContent = U('Pobieranie aktualizacji…'); const err = await api.installUpdate(); if (err) { b.textContent = U('Błąd aktualizacji: ') + err; } } }, 'Zainstaluj i uruchom ponownie') : h('button', { class: 'pri sm', onclick: () => api.openUpdatePage() }, 'Pobierz'), ' ', h('button', { class: 'sm', onclick: () => b.remove() }, 'Później')); document.body.append(b); });
  go('home');
}
init().catch(e => { document.body.textContent = 'Error: ' + e.message; });
})();
