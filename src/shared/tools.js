(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./strings.js'), require('./calc.js'), require('./templates.js'));
  else root.ToolBlocks = factory(root.Strings, root.Calc, root.Templates);
})(typeof self !== 'undefined' ? self : this, function (Strings, Calc, Tpl) {
  const num = Calc.num, { ctx, lines } = Tpl;
  const B = {};
  const sig = (t, l, r) => ({ type: 'sig', left: l, right: r, labels: [t('sig_sign'), t('sig_name'), t('sig_date')] });

  B.boq = function (d, lang) {
    const { t, money: m, date, n } = ctx(lang); const vat = num(d.vat), b = Calc.boq(d.lines, d.markup, vat);
    const rows = b.rows.map((r, i) => [String(i + 1).padStart(2, '0'), r.desc, r.unit || '', n(r.qty), n(r.mat), n(r.lab), n(r.matCost), n(r.labCost), n(r.total)]);
    return { landscape: true, blocks: [
      { type: 'title', title: t('boq_title'), sub: t('boq_sub'), meta: [[t('boq_no'), d.no], [t('date'), date(d.date)]] },
      { type: 'kv', cols: 2, rows: [[t('s_project'), d.project_name], [t('client_c'), d.client_name]] },
      { type: 'table', head: [t('c_no'), t('c_desc'), t('c_unit'), t('c_qty'), t('mat_rate'), t('lab_rate'), t('mat_cost'), t('lab_cost'), t('c_total')], widths: [5, 33, 6, 7, 9, 9, 10, 10, 11], align: ['c', 'l', 'c', 'r', 'r', 'r', 'r', 'r', 'r'], rows },
      { type: 'spacer', h: 8 },
      { type: 'money', rows: [[t('mat_cost'), m(b.mat)], [t('lab_cost'), m(b.lab)], [t('subtotal'), m(b.sub)], [t('markup') + ' (' + n(d.markup) + ' %)', m(b.markup)], [t('total_net'), m(b.net), true], [t('vat_n', { n: n(vat) }), m(b.vat)], [t('total_gross'), m(b.gross), true]] }
    ] };
  };

  B.invoice = function (d, lang, cfg) {
    const { t, money: m, date, n } = ctx(lang); cfg = cfg || {}; const co = cfg.company || {};
    const vat = num(d.vat), r = Calc.invoice(d.lines, vat, d.rot_on, cfg.rotPct || 30, cfg.rotCap || 50000, d.rot_persons, d.rot_manual);
    const rows = (d.lines || []).filter(l => String(l.desc || '').trim() || num(l.qty) || num(l.price)).map((l, i) => [String(i + 1), l.desc, l.unit || '', n(l.qty), n(l.price, 2), n(num(l.qty) * num(l.price), 2)]);
    const money2 = x => Tpl.money(x, lang, 2);
    const blocks = [
      { type: 'title', title: t('inv_title'), sub: '', meta: [[t('inv_no_l'), d.no], [t('date'), date(d.date)], [t('due_date'), date(d.due)]] },
      { type: 'h', text: t('customer'), plain: true },
      { type: 'kv', cols: 2, rows: [[t('name'), d.client_name], [t('orgid'), d.client_id], [t('address'), d.client_address], [t('email'), d.client_email], [t('inv_ref'), d.project_ref], [t('pay_terms'), d.terms]] },
      { type: 'h', text: t('s_inv_lines'), plain: true },
      { type: 'table', head: [t('c_no'), t('c_desc'), t('c_unit'), t('c_qty'), t('c_uprice'), t('c_amount')], widths: [6, 44, 8, 10, 15, 17], align: ['c', 'l', 'c', 'r', 'r', 'r'], rows },
      { type: 'spacer', h: 8 },
      { type: 'money', rows: [[t('total_net'), money2(r.net)], [t('vat_n', { n: n(vat) }), money2(r.vat)], [t('total_gross'), money2(r.gross), true]].concat(d.rot_on ? [[t('less_rot'), '– ' + money2(r.rot)]] : []).concat([[t('amount_due'), money2(r.payable), true]]) }
    ];
    if (d.rot_on) blocks.push({ type: 'note', text: t('rot_basis') + ': ' + money2(r.labNet) + '. ' + t('rot_note') });
    blocks.push({ type: 'h', text: t('s_paydet'), plain: true }, { type: 'kv', rows: [[t('bankgiro'), co.bankgiro || ''], [t('iban'), co.iban || ''], [t('pay_ref'), d.no]] });
    if (cfg.invoiceNote) blocks.push({ type: 'note', text: cfg.invoiceNote });
    blocks.push({ type: 'note', text: t('late_interest') });
    return { blocks };
  };

  B.timesheet = function (d, lang) {
    const { t, money: m, n } = ctx(lang); const ts = Calc.timesheet(d), E = d.employees || [];
    const [yy, mm] = d.month.split('-').map(Number); const monthName = new Date(yy, mm - 1, 1).toLocaleDateString({ pl: 'pl-PL', sv: 'sv-SE', en: 'en-GB' }[lang], { month: 'long', year: 'numeric' });
    const wd = { pl: ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'], sv: ['Sön', 'Mån', 'Tis', 'Ons', 'Tors', 'Fre', 'Lör'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }[lang];
    const rows = [], weekend = [];
    for (let i = 1; i <= ts.dim; i++) {
      const key = d.month + '-' + String(i).padStart(2, '0'), dow = new Date(yy, mm - 1, i).getDay(); const arr = (d.hours && d.hours[key]) || [];
      rows.push([String(i).padStart(2, '0'), wd[dow]].concat(E.map((_, k) => num(arr[k]) ? n(arr[k]) : '')).concat([ts.perDay[key] ? n(ts.perDay[key]) : '']));
      weekend.push(dow === 0 || dow === 6);
    }
    const nE = E.length, w0 = 5, w1 = 6, wt = 9, rest = 100 - w0 - w1 - wt, we = rest / Math.max(1, nE);
    const foot = [
      [{ span: 2, text: t('total_hrs') }].concat(ts.per.map(p => n(p.total))).concat([n(ts.total)]),
      [{ span: 2, text: t('ot_hrs') }].concat(ts.per.map(p => n(p.ot))).concat([n(ts.ot)]),
      [{ span: 2, text: t('reg_hrs') }].concat(ts.per.map(p => n(p.regular))).concat([n(ts.total - ts.ot)]),
      [{ span: 2, text: t('rate') }].concat(E.map(e => n(e.rate))).concat(['']),
      [{ span: 2, text: t('cost'), hi: true }].concat(ts.per.map(p => n(p.cost, 2))).concat([n(ts.cost, 2)])
    ];
    return { landscape: true, blocks: [
      { type: 'title', title: t('ts_title'), sub: t('ts_sub'), meta: [[t('month'), monthName], [t('s_project'), d.project_name], [t('client_c'), d.client_name]] },
      { type: 'table', head: [t('date'), t('day')].concat(E.map((e, i) => e.name || (t('employee') + ' ' + (i + 1)))).concat([t('total_hrs')]), widths: [w0, w1].concat(E.map(() => we)).concat([wt]), align: ['c', 'c'].concat(E.map(() => 'r')).concat(['r']), rows, shade: weekend, foot, compact: true },
      { type: 'note', text: '* ' + t('ot_hrs') + ': > ' + n(d.normal) + ' h / ×' + n(d.otMult) },
      { type: 'spacer', h: 8 }, sig(t, t('site_mgr'), t('approved_by'))
    ] };
  };

  B.budget = function (d, lang) {
    const { t, money: m, date, n } = ctx(lang); const r = Calc.budget(d.rows, d.contract); const pct = x => x == null ? '' : Math.round(x * 100) + ' %';
    const rows = r.rows.map(x => [x.cat, n(x.budget, 2), n(x.actual, 2), n(x.variance, 2), pct(x.pct)]);
    return { blocks: [
      { type: 'title', title: t('bva_title'), sub: t('bva_sub'), meta: [[t('date'), date(d.date)], [t('s_project'), d.project_name]] },
      { type: 'kv', cols: 2, rows: [[t('s_project'), d.project_name], [t('site_mgr'), d.manager], [t('contract_value'), m(d.contract)]] },
      { type: 'table', head: [t('category'), t('budget'), t('actual'), t('variance'), t('pct_used')], widths: [34, 18, 18, 18, 12], align: ['l', 'r', 'r', 'r', 'r'], rows, foot: [[t('total'), n(r.budget, 2), n(r.actual, 2), n(r.variance, 2), pct(r.pct)]], negCol: 3 },
      { type: 'spacer', h: 6 }, { type: 'money', rows: [[t('margin_fc'), m(r.margin), true]] }
    ] };
  };

  B.gantt = function (d, lang) {
    const { t, date, n } = ctx(lang); const g = Calc.gantt(d.tasks, d.start);
    const st = { not: 'st_not', prog: 'st_prog', done: 'st_done', delay: 'st_delay' };
    return { landscape: true, blocks: [
      { type: 'title', title: t('gantt_title'), sub: t('gantt_sub'), meta: [[t('s_project'), d.project_name], [t('site_mgr'), d.manager], [t('date'), date(d.date)]] },
      { type: 'gantt', cols: g.cols, rows: g.rows.map((r, i) => ({ no: String(i + 1), name: r.name, resp: r.resp, start: r.start ? date(r.start) : '', end: r.end ? date(r.end) : '', days: r.days, status: t(st[r.status] || 'st_not'), delay: r.status === 'delay', pct: (r.pct || r.pct === 0) ? n(r.pct) + '%' : '', active: r.active })),
        labels: [t('c_no'), t('task'), t('resp'), t('start_date'), t('finish_date'), t('days'), t('status'), t('pct_done')], weekLabels: g.cols.map(c => c.slice(8, 10) + '.' + c.slice(5, 7)) }
    ] };
  };
  return B;
});
