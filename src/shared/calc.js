(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Calc = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

  // Kosztorys / BOQ: linie {desc, unit, qty, mat, lab}; narzut %, VAT %
  function boq(lines, markupPct, vatPct) {
    let mat = 0, lab = 0;
    const rows = (lines || []).map(l => {
      const q = num(l.qty), m = q * num(l.mat), b = q * num(l.lab);
      mat += m; lab += b;
      return Object.assign({}, l, { matCost: m, labCost: b, total: m + b });
    });
    const k = 1 + num(markupPct) / 100;
    const sub = mat + lab, net = sub * k, markup = net - sub;
    const vat = net * num(vatPct) / 100, gross = net + vat;
    return { rows, mat, lab, sub, markup, net, vat, gross, matNet: mat * k, labNet: lab * k, k };
  }
  // ROT: pct (30) od robocizny brutto (z VAT), limit capPerPerson * osoby
  function rot(labNet, vatPct, pct, cap, persons) {
    const labGross = num(labNet) * (1 + num(vatPct) / 100);
    const raw = labGross * num(pct) / 100;
    const limit = num(cap) * Math.max(1, num(persons));
    return { labGross, raw, limit, rot: Math.min(raw, limit) };
  }
  // Faktura: linie {desc, unit, qty, price, labour (część robocizny w cenie jedn.)}
  function invoice(lines, vatPct, rotOn, rotPct, rotCap, persons, rotManual) {
    let net = 0, labNet = 0;
    (lines || []).forEach(l => { const q = num(l.qty); net += q * num(l.price); labNet += (l.labour === true || l.labour === 'true') ? q * num(l.price) : q * num(l.labour); });
    const vat = net * num(vatPct) / 100, gross = net + vat;
    let rotAmt = 0;
    if (rotOn) rotAmt = (rotManual !== '' && rotManual != null && num(rotManual) > 0) ? num(rotManual) : rot(labNet, vatPct, rotPct, rotCap, persons).rot;
    return { net, vat, gross, labNet, rot: rotAmt, payable: gross - rotAmt };
  }
  // Ewidencja czasu
  function daysInMonth(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
  function timesheet(ts) {
    const n = (ts.employees || []).length, normal = num(ts.normal) || 8, mult = num(ts.otMult) || 1.5;
    const res = (ts.employees || []).map(() => ({ total: 0, ot: 0, regular: 0, cost: 0 }));
    const perDay = {};
    const dim = daysInMonth(ts.month);
    for (let d = 1; d <= dim; d++) {
      const key = ts.month + '-' + String(d).padStart(2, '0');
      const arr = (ts.hours && ts.hours[key]) || [];
      let day = 0;
      for (let i = 0; i < n; i++) { const h = num(arr[i]); day += h; res[i].total += h; res[i].ot += Math.max(0, h - normal); }
      perDay[key] = day;
    }
    let totH = 0, totC = 0, totOt = 0;
    res.forEach((r, i) => { r.regular = r.total - r.ot; const rate = num(ts.employees[i].rate); r.cost = r.regular * rate + r.ot * rate * mult; totH += r.total; totC += r.cost; totOt += r.ot; });
    return { per: res, perDay, total: totH, ot: totOt, cost: totC, dim };
  }
  // Budżet
  function budget(rows, contract) {
    let b = 0, a = 0;
    const out = (rows || []).map(r => { const bb = num(r.budget), aa = num(r.actual); b += bb; a += aa; return { cat: r.cat, budget: bb, actual: aa, variance: bb - aa, pct: bb ? aa / bb : null }; });
    return { rows: out, budget: b, actual: a, variance: b - a, pct: b ? a / b : null, margin: num(contract) - a };
  }
  function addDays(iso, n) { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function mondayOf(iso) { const d = new Date(iso + 'T00:00:00'); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.toISOString().slice(0, 10); }
  // Harmonogram: zadania {name, resp, start, end, status, pct}
  function gantt(tasks, startIso, weeks) {
    const valid = (tasks || []).filter(t => t.start && t.end);
    const first = mondayOf(startIso || (valid.length ? valid.map(t => t.start).sort()[0] : new Date().toISOString().slice(0, 10)));
    const maxEnd = valid.length ? valid.map(t => t.end).sort().slice(-1)[0] : first;
    let w = weeks || Math.max(8, Math.ceil((new Date(maxEnd) - new Date(first)) / 604800000) + 2);
    w = Math.min(w, 52);
    const cols = []; for (let i = 0; i < w; i++) cols.push(addDays(first, i * 7));
    const rows = (tasks || []).map(t => {
      const days = (t.start && t.end) ? Math.round((new Date(t.end) - new Date(t.start)) / 86400000) + 1 : '';
      const active = cols.map(c => !!(t.start && t.end && t.start <= addDays(c, 6) && t.end >= c));
      return Object.assign({}, t, { days, active });
    });
    return { cols, rows, first };
  }
  return { num, r2, boq, rot, invoice, timesheet, budget, gantt, daysInMonth, addDays, mondayOf };
});
