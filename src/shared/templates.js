(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./strings.js'), require('./calc.js'));
  else root.Templates = factory(root.Strings, root.Calc);
})(typeof self !== 'undefined' ? self : this, function (Strings, Calc) {
  const num = Calc.num;
  const LOC = { pl: 'pl-PL', sv: 'sv-SE', en: 'en-GB' };
  const WEEKDAYS = { pl: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'], sv: ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  function fmtDate(iso, lang) { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); if (isNaN(d)) return iso; return d.toLocaleDateString(LOC[lang] || 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function weekday(iso, lang) { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? '' : WEEKDAYS[lang][d.getDay()]; }
  function fmtNum(n, lang, dec) {
    n = num(n); const intLike = Math.abs(n - Math.round(n)) < 0.005;
    const min = dec != null ? dec : (intLike ? 0 : 2);
    return n.toLocaleString(LOC[lang] || 'en-GB', { minimumFractionDigits: min, maximumFractionDigits: Math.max(min, 2) }).replace(/\u00a0|\u202f/g, ' ');
  }
  const money = (n, lang, dec) => fmtNum(n, lang, dec) + ' SEK';
  const lines = s => String(s == null ? '' : s).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const plusDays = (iso, n) => Calc.addDays(iso || todayIso(), n);

  function ctx(lang) { return { t: (k, v) => Strings.t(lang, k, v), money: (n, d) => money(n, lang, d), date: i => fmtDate(i, lang), n: (x, d) => fmtNum(x, lang, d) }; }

  // ---- pomocnicze definicje pól ----
  const F = (k, label, type, o) => Object.assign({ k, label, type: type || 'text' }, o || {});
  const clientFields = (idPfx) => [
    F('client_name', 'Nazwa / imię i nazwisko', 'text', { g: 'Klient / Zamawiający' }),
    F('client_id', 'Nr org. / personnummer', 'text', { g: 'Klient / Zamawiający' }),
    F('client_address', 'Adres', 'text', { g: 'Klient / Zamawiający' }),
    F('client_phone', 'Telefon', 'text', { g: 'Klient / Zamawiający' }),
    F('client_email', 'E-mail', 'text', { g: 'Klient / Zamawiający' })
  ];
  const projectFields = () => [
    F('project_name', 'Nazwa projektu', 'text', { g: 'Projekt', full: true }),
    F('site_address', 'Adres budowy', 'text', { g: 'Projekt' }),
    F('property', 'Oznaczenie nieruchomości (fastighetsbeteckning)', 'text', { g: 'Projekt' })
  ];
  const docHead = (prefixLabel) => [
    F('no', prefixLabel, 'text', { g: 'Dokument', numbered: true }),
    F('date', 'Data dokumentu', 'date', { g: 'Dokument', def: todayIso })
  ];
  const sigBlock = (t, left, right) => ({ type: 'sig', left, right, labels: [t('sig_sign'), t('sig_name'), t('sig_date')] });
  const checksFrom = (t, d, key, items) => ({ type: 'checks', cols: 2, items: items.map(i => ({ text: t('chk_' + i), on: (d[key] || []).includes(i) })) });

  const T = {};

  // ===================== OFERTA =====================
  T.quotation = {
    id: 'quotation', cat: 'oferty', icon: '📄', num: 'QUO', title: 'Oferta', desc: 'Oferta i propozycja cenowa z zakresem prac, ceną i warunkami',
    fields: [
      ...docHead('Nr oferty'), F('valid', 'Ważna do', 'date', { g: 'Dokument', def: () => plusDays(todayIso(), 30) }),
      ...clientFields(), ...projectFields(),
      F('contact', 'Osoba kontaktowa (JR Pro Bygg)', 'text', { g: 'Projekt' }), F('start', 'Planowany start', 'text', { g: 'Projekt' }), F('duration', 'Czas realizacji', 'text', { g: 'Projekt' }),
      F('lines', 'Pozycje zakresu prac i cena', 'rows', { g: 'Zakres prac i cena', full: true, cols: [
        { k: 'desc', label: 'Opis pozycji', type: 'textarea', w: 46 }, { k: 'unit', label: 'Jedn.', type: 'text', w: 8 }, { k: 'qty', label: 'Ilość', type: 'number', w: 9 }, { k: 'mat', label: 'Materiał / jedn.', type: 'number', w: 13 }, { k: 'lab', label: 'Robocizna / jedn.', type: 'number', w: 13 }], def: () => [{ desc: '', unit: 'kpl', qty: 1, mat: 0, lab: 0 }] }),
      F('markup', 'Narzut % (0 jeśli ceny są końcowe)', 'number', { g: 'Zakres prac i cena', def: () => 0 }),
      F('vat', 'VAT %', 'number', { g: 'Zakres prac i cena', defSet: 'vat' }),
      F('subs', 'Podwykonawcy (kwota netto; 0 = wliczone w pozycje)', 'number', { g: 'Zakres prac i cena', def: () => 0 }),
      F('other', 'Inne koszty (kwota netto)', 'number', { g: 'Zakres prac i cena', def: () => 0 }),
      F('show_prices', 'Pokaż ceny jednostkowe i wartości w tabeli zakresu', 'bool', { g: 'Zakres prac i cena' }),
      F('rot_mode', 'Odliczenie ROT', 'select', { g: 'Zakres prac i cena', opts: [['auto', 'Oblicz automatycznie z robocizny'], ['tbd', 'Do potwierdzenia'], ['na', 'Nie dotyczy'], ['amount', 'Kwota ręczna']], def: () => 'tbd' }),
      F('rot_persons', 'Liczba osób w ROT (limit)', 'number', { g: 'Zakres prac i cena', def: () => 1 }),
      F('rot_amount', 'Kwota ROT (ręczna)', 'number', { g: 'Zakres prac i cena', def: () => 0 }),
      F('assumptions', 'Założenia (każda w nowej linii)', 'textarea', { g: 'Warunki', full: true }),
      F('options', 'Opcje niewliczone w cenę (każda w nowej linii)', 'textarea', { g: 'Warunki', full: true }),
      F('payment', 'Warunki płatności (każdy w nowej linii)', 'textarea', { g: 'Warunki', full: true, defKey: 'def_pay_quote' }),
      F('exclusions', 'Wyłączenia (każde w nowej linii)', 'textarea', { g: 'Warunki', full: true, defKey: 'def_excl' }),
      F('terms', 'Warunki ogólne', 'textarea', { g: 'Warunki', full: true, defKey: 'def_terms_quote' })
    ],
    build(d, lang, cfg) {
      const { t, money: m, date, n } = ctx(lang); cfg = cfg || {};
      const vat = num(d.vat), b = Calc.boq(d.lines, d.markup, vat), subs = num(d.subs), other = num(d.other);
      const net = b.net + subs + other, vatAmt = net * vat / 100, gross = net + vatAmt;
      let rotTxt, rotVal = 0;
      if (d.rot_mode === 'auto') { rotVal = Calc.rot(b.labNet, vat, cfg.rotPct || 30, cfg.rotCap || 50000, d.rot_persons).rot; rotTxt = '– ' + m(rotVal); }
      else if (d.rot_mode === 'amount') { rotVal = num(d.rot_amount); rotTxt = '– ' + m(rotVal); }
      else if (d.rot_mode === 'na') rotTxt = t('na'); else rotTxt = t('tbd');
      const showP = !!d.show_prices;
      const head = [t('c_no'), t('c_desc'), t('c_unit'), t('c_qty')], widths = [7, 63, 12, 18], align = ['c', 'l', 'c', 'r'];
      if (showP) { head.push(t('c_uprice'), t('c_amount')); widths.splice(0, 4, 6, 40, 9, 11); widths.push(16, 18); align.push('r', 'r'); }
      const rows = b.rows.map((r, i) => { const row = [String(i + 1).padStart(2, '0'), r.desc, r.unit || '', n(r.qty)]; if (showP) { row.push(n((num(r.mat) + num(r.lab)) * b.k), n(r.total * b.k)); } return row; });
      const blocks = [
        { type: 'title', title: t('quotation'), sub: t('quotation_sub'), meta: [[t('quote_no'), d.no], [t('date'), date(d.date)], [t('valid_until'), date(d.valid)]] },
        { type: 'h', text: t('customer') },
        { type: 'kv', cols: 2, rows: [[t('name'), d.client_name], [t('phone'), d.client_phone], [t('address'), d.client_address], [t('email'), d.client_email], [t('property'), d.property], [t('orgid'), d.client_id]] },
        { type: 'h', text: t('s_project') },
        { type: 'kv', rows: [[t('project_name'), d.project_name], [t('site_address'), d.site_address], [t('contact_person'), d.contact], [t('planned_start'), d.start], [t('duration'), d.duration]] },
        { type: 'h', text: t('s_scope') },
        { type: 'table', head, widths, align, rows, foot: showP ? [[{ span: 5, text: t('total_net') + ' (' + t('labour').toLowerCase() + ' + ' + t('materials').toLowerCase() + ')' }, n(b.net)]] : null },
        { type: 'h', text: t('s_price') },
        { type: 'money', rows: [
          [t('labour'), m(b.labNet)], [t('materials'), m(b.matNet)], [t('subs'), subs ? m(subs) : t('included')], [t('other'), m(other)],
          [t('total_net'), m(net), true], [t('vat_n', { n: n(vat) }), m(vatAmt)], [t('total_gross'), m(gross), true], [t('rot_ded'), rotTxt], [t('payable_client'), m(gross - rotVal), true]] },
        { type: 'note', text: t('rot_note') }
      ];
      if (lines(d.options).length) blocks.push({ type: 'p', text: t('options') + ': ' + lines(d.options).join('; ') });
      if (lines(d.assumptions).length) { blocks.push({ type: 'h', text: t('s_assump') }, { type: 'bullets', items: lines(d.assumptions) }); }
      blocks.push({ type: 'h', text: t('s_pay') }, { type: 'bullets', items: lines(d.payment) });
      if (lines(d.exclusions).length) blocks.push({ type: 'h', text: t('s_excl') }, { type: 'bullets', items: lines(d.exclusions) });
      blocks.push({ type: 'h', text: t('s_terms') }, { type: 'kv', rows: [[t('gen_cond'), lines(d.terms).join(' ')], [t('validity'), t('validity_txt')]] },
        { type: 'h', text: t('s_accept') }, { type: 'p', text: t('accept_txt') }, sigBlock(t, t('jr'), t('customer')));
      return blocks;
    }
  };

  // ===================== UMOWA =====================
  const gcOpts = [['AB 04', 'AB 04'], ['ABT 06', 'ABT 06'], ['Konsumenttjänstlagen', 'Konsumenttjänstlagen (konsumenci)']];
  T.contract = {
    id: 'contract', cat: 'umowy', icon: '📑', num: 'CON', title: 'Umowa o roboty budowlane', desc: 'Entreprenadkontrakt / umowa z klientem (zakres, cena, terminy, gwarancja)',
    fields: [
      ...docHead('Nr umowy'), ...clientFields(), F('client_contact', 'Kontakt do Zamawiającego (telefon / e-mail)', 'text', { g: 'Klient / Zamawiający' }), ...projectFields(),
      F('scope', 'Zakres prac (każda pozycja w nowej linii)', 'textarea', { g: 'Zakres', full: true, rows: 7 }),
      F('annexes', 'Załączniki w kolejności ważności (każdy w nowej linii)', 'textarea', { g: 'Zakres', full: true }),
      F('net', 'Wynagrodzenie netto (SEK)', 'number', { g: 'Wynagrodzenie' }), F('vat', 'VAT %', 'number', { g: 'Wynagrodzenie', defSet: 'vat' }),
      F('rot_mode', 'Odliczenie ROT', 'select', { g: 'Wynagrodzenie', opts: [['tbd', 'Do potwierdzenia'], ['na', 'Nie dotyczy'], ['amount', 'Kwota']], def: () => 'tbd' }), F('rot_amount', 'Kwota ROT', 'number', { g: 'Wynagrodzenie', def: () => 0 }),
      F('basis', 'Podstawa wynagrodzenia', 'select', { g: 'Wynagrodzenie', opts: [['fixed', 'Cena ryczałtowa'], ['running', 'Według faktycznych nakładów'], ['est', 'Kosztorys orientacyjny']], def: () => 'fixed' }),
      F('boq_note', 'Dodaj zapis o rozliczaniu różnic ilościowych wg BOQ', 'bool', { g: 'Wynagrodzenie' }),
      F('payment', 'Warunki płatności (każdy w nowej linii)', 'textarea', { g: 'Płatności', full: true, defKey: 'def_pay_contract' }),
      F('retention', 'Zatrzymanie (kaucja)', 'text', { g: 'Płatności' }),
      F('start', 'Data rozpoczęcia', 'text', { g: 'Terminy' }), F('finish', 'Data zakończenia', 'text', { g: 'Terminy' }), F('hours', 'Dni i godziny pracy', 'text', { g: 'Terminy' }), F('access', 'Dostęp do lokalu od', 'text', { g: 'Terminy' }),
      F('warranty', 'Okres gwarancji (np. „5 lat od odbioru”)', 'text', { g: 'Gwarancja i prawo' }), F('insurer', 'Ubezpieczyciel', 'text', { g: 'Gwarancja i prawo' }), F('policy', 'Nr polisy', 'text', { g: 'Gwarancja i prawo' }),
      F('cond', 'Warunki ogólne', 'select', { g: 'Gwarancja i prawo', opts: gcOpts, def: () => 'AB 04' }), F('court', 'Sąd właściwy', 'text', { g: 'Gwarancja i prawo', def: () => 'Stockholms tingsrätt' })
    ],
    build(d, lang) {
      const { t, money: m, date, n } = ctx(lang); const vat = num(d.vat), net = num(d.net), vatAmt = net * vat / 100, gross = net + vatAmt;
      const rotVal = d.rot_mode === 'amount' ? num(d.rot_amount) : 0, rotTxt = d.rot_mode === 'amount' ? '– ' + m(rotVal) : (d.rot_mode === 'na' ? t('na') : t('tbd'));
      const basisKey = { fixed: 'basis_fixed', running: 'basis_running', est: 'basis_est' };
      const basisLine = ['fixed', 'running', 'est'].map(x => (d.basis === x ? '☒ ' : '☐ ') + t(basisKey[x])).join('  ') + '.' + (d.boq_note ? ' ' + t('basis_note') : '');
      const blocks = [
        { type: 'title', title: t('contract_title'), sub: t('contract_sub'), meta: [[t('contract_no'), d.no], [t('date'), date(d.date)]] },
        { type: 'h', text: t('s_parties') },
        { type: 'kv', rows: [[t('contractor'), 'JR Pro Bygg AB'], [t('client_c'), d.client_name], [t('client_addr'), d.client_address], [t('orgid'), d.client_id], [t('client_contact'), d.client_contact || [d.client_phone, d.client_email].filter(Boolean).join(' / ')]] },
        { type: 'h', text: t('s_object') },
        { type: 'kv', rows: [[t('project_name'), d.project_name], [t('site_address'), d.site_address], [t('property'), d.property]] },
        { type: 'h', text: t('s_scope') }, { type: 'p', text: t('scope_intro') },
        { type: 'box', paras: lines(d.scope).concat(lines(d.annexes).length ? [t('annexes') + ':'].concat(lines(d.annexes).map((x, i) => (i + 1) + '. ' + x)) : []) },
        { type: 'h', text: t('s_fee') },
        { type: 'money', rows: [[t('fee_net'), m(net)], [t('vat_n', { n: n(vat) }), m(vatAmt)], [t('fee_gross'), m(gross)], [t('rot_ded'), rotTxt], [t('payable_cc'), m(gross - rotVal), true]] },
        { type: 'p', text: t('basis') + ': ' + basisLine },
        { type: 'h', text: t('s_pay_c') },
        { type: 'bullets', items: lines(d.payment).concat([t('retention') + ': ' + (d.retention || t('none'))]) },
        { type: 'h', text: t('s_time') },
        { type: 'kv', cols: 2, rows: [[t('start_date'), d.start], [t('finish_date'), d.finish], [t('work_hours'), d.hours], [t('access_from'), d.access]] },
        { type: 'p', text: t('time_ext') },
        { type: 'h', text: t('s_ata') }, { type: 'p', text: t('ata_txt') },
        { type: 'h', text: t('s_duties') }, { type: 'bullets', items: [t('duty_contractor'), t('duty_client')] },
        { type: 'h', text: t('s_ins') }, { type: 'p', text: t('ins_txt', { insurer: d.insurer || '______________', policy: d.policy || '______________', warranty: d.warranty || '______' }) },
        { type: 'h', text: t('s_term') }, { type: 'p', text: t('term_txt') },
        { type: 'h', text: t('s_law') }, { type: 'p', text: t('law_txt', { cond: d.cond || 'AB 04', court: d.court || '______' }) },
        { type: 'h', text: t('s_sign') }, sigBlock(t, t('for_jr'), t('client_c'))
      ];
      return blocks;
    }
  };

  // ===================== PODWYKONAWCA =====================
  T.subcontract = {
    id: 'subcontract', cat: 'umowy', icon: '🤝', num: 'SUB', title: 'Umowa podwykonawcza', desc: 'Underentreprenadkontrakt – zlecenie robót podwykonawcy',
    fields: [
      ...docHead('Nr umowy'),
      F('sub_name', 'Podwykonawca – firma', 'text', { g: 'Podwykonawca' }), F('sub_org', 'Nr org.', 'text', { g: 'Podwykonawca' }), F('sub_address', 'Adres', 'text', { g: 'Podwykonawca' }), F('sub_contact', 'Osoba kontaktowa / telefon / e-mail', 'text', { g: 'Podwykonawca' }),
      ...projectFields(), F('client_name', 'Inwestor / klient (opcjonalnie)', 'text', { g: 'Projekt' }),
      F('scope', 'Zakres prac podwykonawcy (każda pozycja w nowej linii)', 'textarea', { g: 'Zakres', full: true, rows: 6 }),
      F('net', 'Wynagrodzenie netto (SEK)', 'number', { g: 'Cena i płatność' }), F('vat', 'VAT %', 'number', { g: 'Cena i płatność', defSet: 'vat' }),
      F('basis', 'Rodzaj wynagrodzenia', 'select', { g: 'Cena i płatność', opts: [['fixed', 'Cena ryczałtowa'], ['running', 'Według faktycznych nakładów'], ['est', 'Kosztorys orientacyjny']], def: () => 'fixed' }),
      F('payment', 'Warunki płatności (każdy w nowej linii)', 'textarea', { g: 'Cena i płatność', full: true, defKey: 'def_pay_contract' }),
      F('retention', 'Zatrzymanie (kaucja)', 'text', { g: 'Cena i płatność' }),
      F('start', 'Data rozpoczęcia', 'text', { g: 'Terminy' }), F('finish', 'Data zakończenia', 'text', { g: 'Terminy' }),
      F('reqs', 'Wymagania wobec podwykonawcy (każde w nowej linii)', 'textarea', { g: 'Wymagania', full: true, defKey: 'sub_req', rows: 6 }),
      F('warranty', 'Okres gwarancji', 'text', { g: 'Gwarancja i prawo' }), F('cond', 'Warunki ogólne', 'select', { g: 'Gwarancja i prawo', opts: gcOpts.slice(0, 2), def: () => 'AB 04' }), F('court', 'Sąd właściwy', 'text', { g: 'Gwarancja i prawo', def: () => 'Stockholms tingsrätt' })
    ],
    build(d, lang) {
      const { t, money: m, date, n } = ctx(lang); const vat = num(d.vat), net = num(d.net), vatAmt = net * vat / 100;
      const basisKey = { fixed: 'basis_fixed', running: 'basis_running', est: 'basis_est' };
      return [
        { type: 'title', title: t('sub_title'), sub: t('sub_sub'), meta: [[t('contract_no'), d.no], [t('date'), date(d.date)]] },
        { type: 'h', text: t('s_parties') },
        { type: 'kv', rows: [[t('main_contractor'), 'JR Pro Bygg AB'], [t('subcontractor'), d.sub_name], [t('orgnr'), d.sub_org], [t('address'), d.sub_address], [t('client_contact'), d.sub_contact]] },
        { type: 'h', text: t('s_object') },
        { type: 'kv', rows: [[t('project_name'), d.project_name], [t('site_address'), d.site_address], [t('client_c'), d.client_name]] },
        { type: 'h', text: t('s_scope') }, { type: 'box', paras: lines(d.scope) },
        { type: 'h', text: t('s_fee') },
        { type: 'money', rows: [[t('fee_net'), m(net)], [t('vat_n', { n: n(vat) }), m(vatAmt)], [t('fee_gross'), m(net + vatAmt), true]] },
        { type: 'p', text: t('price_basis') + ': ' + t(basisKey[d.basis] || 'basis_fixed') },
        { type: 'h', text: t('s_pay_c') }, { type: 'bullets', items: lines(d.payment).concat([t('retention') + ': ' + (d.retention || t('none'))]) },
        { type: 'h', text: t('s_time') }, { type: 'kv', cols: 2, rows: [[t('start_date'), d.start], [t('finish_date'), d.finish]] }, { type: 'p', text: t('time_ext') },
        { type: 'h', text: t('s_sub_reqs') }, { type: 'bullets', items: lines(d.reqs) },
        { type: 'h', text: t('s_ata') }, { type: 'p', text: t('ata_txt') },
        { type: 'h', text: t('s_sub_defects') }, { type: 'p', text: t('sub_defects', { warranty: d.warranty || '______' }) },
        { type: 'h', text: t('s_term') }, { type: 'p', text: t('term_txt') },
        { type: 'h', text: t('s_law') }, { type: 'p', text: t('law_txt', { cond: d.cond || 'AB 04', court: d.court || '______' }) },
        { type: 'h', text: t('s_sign') }, sigBlock(t, t('jr'), t('subcontractor'))
      ];
    }
  };

  // ===================== ZLECENIE ZMIANY (ÄTA) =====================
  const reasons = ['client', 'site', 'design', 'auth', 'material', 'other'];
  T.changeorder = {
    id: 'changeorder', cat: 'umowy', icon: '🔁', num: 'CO', title: 'Zlecenie zmiany (ÄTA)', desc: 'Ändringsorder – zmiana zakresu / prace dodatkowe z wpływem na cenę i termin',
    fields: [
      ...docHead('Nr zlecenia zmiany'), F('contract_no', 'Nr umowy', 'text', { g: 'Dokument' }), ...clientFields(), ...projectFields(),
      F('description', 'Opis zmiany', 'textarea', { g: 'Zmiana', full: true, rows: 5 }),
      F('reason', 'Powód zmiany', 'select', { g: 'Zmiana', opts: [['client', 'Wniosek Zamawiającego'], ['site', 'Nieprzewidziane warunki'], ['design', 'Zmiana projektu'], ['auth', 'Wymóg organu / BRF'], ['material', 'Niedostępność materiału'], ['other', 'Inne']], def: () => 'client' }),
      F('labour', 'Robocizna (netto)', 'number', { g: 'Cena', def: () => 0 }), F('materials', 'Materiały (netto)', 'number', { g: 'Cena', def: () => 0 }), F('subs', 'Podwykonawcy (netto)', 'number', { g: 'Cena', def: () => 0 }), F('other', 'Inne (netto)', 'number', { g: 'Cena', def: () => 0 }),
      F('vat', 'VAT %', 'number', { g: 'Cena', defSet: 'vat' }),
      F('orig', 'Pierwotne wynagrodzenie netto', 'number', { g: 'Cena', def: () => 0 }), F('prev', 'Wcześniejsze zatwierdzone zmiany (netto)', 'number', { g: 'Cena', def: () => 0 }),
      F('days', 'Dodatkowe dni robocze', 'number', { g: 'Termin', def: () => 0 }), F('new_finish', 'Nowy termin zakończenia', 'text', { g: 'Termin' })
    ],
    build(d, lang) {
      const { t, money: m, date, n } = ctx(lang); const vat = num(d.vat);
      const net = num(d.labour) + num(d.materials) + num(d.subs) + num(d.other), vatAmt = net * vat / 100;
      return [
        { type: 'title', title: t('co_title'), sub: t('co_sub'), meta: [[t('co_no'), d.no], [t('date'), date(d.date)], [t('contract_no'), d.contract_no]] },
        { type: 'h', text: t('s_project') },
        { type: 'kv', cols: 2, rows: [[t('project_name'), d.project_name], [t('client_c'), d.client_name], [t('site_address'), d.site_address], [t('phone'), d.client_phone]] },
        { type: 'h', text: t('s_co_desc') }, { type: 'box', paras: lines(d.description) },
        { type: 'h', text: t('s_co_reason') },
        { type: 'checks', cols: 3, items: [['client', 'r_client'], ['site', 'r_site'], ['design', 'r_design'], ['auth', 'r_auth'], ['material', 'r_material'], ['other', 'r_other']].map(([v, k]) => ({ text: t(k), on: d.reason === v })) },
        { type: 'h', text: t('s_co_cost') },
        { type: 'money', rows: [[t('labour'), m(d.labour)], [t('materials'), m(d.materials)], [t('subs'), m(d.subs)], [t('other'), m(d.other)], [t('total_net'), m(net), true], [t('vat_n', { n: n(vat) }), m(vatAmt)], [t('total_gross'), m(net + vatAmt), true]] },
        { type: 'h', text: t('s_co_time') }, { type: 'kv', cols: 2, rows: [[t('add_days'), n(d.days)], [t('new_finish'), d.new_finish]] },
        { type: 'h', text: t('s_co_sum') },
        { type: 'money', rows: [[t('orig_sum'), m(d.orig)], [t('prev_changes'), m(d.prev)], [t('this_change'), m(net)], [t('revised'), m(num(d.orig) + num(d.prev) + net), true]] },
        { type: 'h', text: t('s_approval') }, { type: 'p', text: t('co_approval') }, sigBlock(t, t('jr'), t('client_c'))
      ];
    }
  };

  // ===================== PROTOKÓŁ ODBIORU =====================
  const hoItems = ['ho1', 'ho2', 'ho3', 'ho4', 'ho5', 'ho6', 'ho7', 'ho8', 'ho9'];
  T.handover = {
    id: 'handover', cat: 'umowy', icon: '✅', num: 'HC', title: 'Protokół odbioru', desc: 'Överlämningsprotokoll – odbiór końcowy, lista odbiorowa, gwarancja',
    fields: [
      ...docHead('Nr protokołu'), F('contract_no', 'Nr umowy', 'text', { g: 'Dokument' }), ...clientFields(), ...projectFields(),
      F('start', 'Data rozpoczęcia robót', 'text', { g: 'Projekt' }), F('finish', 'Data zakończenia robót', 'text', { g: 'Projekt' }),
      F('items', 'Lista odbiorowa', 'checks', { g: 'Odbiór', full: true, opts: [['ho1', 'Prace wykonane zgodnie z umową i zleceniami zmian'], ['ho2', 'Odbiór końcowy przeprowadzony'], ['ho3', 'Lista usterek zamknięta'], ['ho4', 'Teren sprzątnięty, odpady wywiezione'], ['ho5', 'Klucze i dostęp przekazane'], ['ho6', 'Instrukcje obsługi i konserwacji przekazane'], ['ho7', 'Gwarancje i dokumenty produktów przekazane'], ['ho8', 'Certyfikaty i protokoły pomiarów'], ['ho9', 'Dokumentacja powykonawcza / zdjęcia']], def: () => ['ho1', 'ho2', 'ho3', 'ho4'] }),
      F('outstanding', 'Pozostałe do wykonania (każda pozycja w nowej linii)', 'textarea', { g: 'Odbiór', full: true }),
      F('warr_period', 'Okres gwarancji', 'text', { g: 'Gwarancja' }), F('warr_start', 'Początek gwarancji', 'text', { g: 'Gwarancja' }), F('warr_end', 'Koniec gwarancji', 'text', { g: 'Gwarancja' }),
      F('accept', 'Zamawiający odbiera prace', 'select', { g: 'Odbiór', opts: [['ok', 'Bez zastrzeżeń'], ['rem', 'Z zastrzeżeniami wymienionymi w protokole']], def: () => 'ok' })
    ],
    build(d, lang) {
      const { t, date } = ctx(lang);
      return [
        { type: 'title', title: t('ho_title'), sub: t('ho_sub'), meta: [[t('ho_no'), d.no], [t('ho_date'), date(d.date)], [t('contract_no'), d.contract_no]] },
        { type: 'h', text: t('s_project') },
        { type: 'kv', cols: 2, rows: [[t('project_name'), d.project_name], [t('site_address'), d.site_address], [t('client_c'), d.client_name], [t('contract_no'), d.contract_no], [t('start_date'), d.start], [t('finish_date'), d.finish]] },
        { type: 'h', text: t('s_ho_stmt') }, { type: 'p', text: t('ho_stmt') },
        { type: 'h', text: t('s_ho_check') }, checksFrom(t, d, 'items', hoItems),
        { type: 'h', text: t('s_ho_out') }, lines(d.outstanding).length ? { type: 'bullets', items: lines(d.outstanding) } : { type: 'p', text: t('none') },
        { type: 'h', text: t('s_ho_warr') }, { type: 'kv', cols: 2, rows: [[t('warr_period'), d.warr_period], [t('warr_start'), d.warr_start], [t('warr_end'), d.warr_end]] }, { type: 'p', text: t('ho_warr_txt') },
        { type: 'h', text: t('s_accept') }, { type: 'p', text: t('ho_accept') + ': ' + (d.accept === 'rem' ? t('ho_acc_rem') : t('ho_acc_ok')) + '.' }, sigBlock(t, t('jr'), t('client_c'))
      ];
    }
  };

  // ===================== PISMO OGÓLNE =====================
  T.letter = {
    id: 'letter', cat: 'pisma', icon: '✉️', num: 'LTR', title: 'Pismo ogólne', desc: 'List firmowy na papierze z nagłówkiem JR Pro Bygg AB',
    fields: [
      F('date', 'Data', 'date', { g: 'Pismo', def: todayIso }), F('place', 'Miejscowość', 'text', { g: 'Pismo', def: () => 'Åkersberga' }), F('ref', 'Nasz znak (opcjonalnie)', 'text', { g: 'Pismo' }),
      F('client_name', 'Odbiorca – nazwa', 'text', { g: 'Odbiorca' }), F('client_address', 'Odbiorca – adres (ulica)', 'text', { g: 'Odbiorca' }), F('client_city', 'Kod pocztowy i miasto', 'text', { g: 'Odbiorca' }), F('client_email', 'E-mail odbiorcy', 'text', { g: 'Odbiorca' }),
      F('subject', 'Dotyczy', 'text', { g: 'Treść', full: true }),
      F('salutation', 'Zwrot grzecznościowy', 'text', { g: 'Treść', full: true, defKey: 'def_salutation' }),
      F('body', 'Treść pisma (akapity oddziel pustą linią)', 'textarea', { g: 'Treść', full: true, rows: 12 }),
      F('closing', 'Zakończenie', 'text', { g: 'Treść', defKey: 'def_closing' }), F('sender', 'Podpisuje (imię i nazwisko)', 'text', { g: 'Treść' }), F('sender_title', 'Stanowisko', 'text', { g: 'Treść' })
    ],
    build(d, lang) {
      const { t, date } = ctx(lang);
      const paras = String(d.body || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
      return [
        { type: 'p', text: [d.place, date(d.date)].filter(Boolean).join(', '), align: 'r' },
        d.ref ? { type: 'p', text: t('rem_ref') + ': ' + d.ref, align: 'r' } : null,
        { type: 'spacer', h: 10 },
        { type: 'lines', items: [d.client_name, d.client_address, d.client_city, d.client_email].filter(Boolean) },
        { type: 'spacer', h: 10 },
        d.subject ? { type: 'p', text: t('subject') + ': ' + d.subject, bold: true } : null,
        { type: 'spacer', h: 6 },
        { type: 'p', text: d.salutation }
      ].concat(paras.map(p => ({ type: 'p', text: p, multi: true })), [
        { type: 'spacer', h: 8 }, { type: 'p', text: d.closing }, { type: 'spacer', h: 26 },
        { type: 'lines', items: [d.sender, [d.sender_title, 'JR Pro Bygg AB'].filter(Boolean).join(', ')], bold1: true }
      ]).filter(Boolean);
    }
  };

  // ===================== WEZWANIE DO ZAPŁATY =====================
  T.reminder = {
    id: 'reminder', cat: 'pisma', icon: '⏰', num: 'REM', title: 'Wezwanie do zapłaty', desc: 'Betalningspåminnelse – przypomnienie o nieopłaconej fakturze (z opłatą i odsetkami)',
    fields: [
      F('no', 'Nr referencyjny', 'text', { g: 'Dokument', numbered: true }), F('date', 'Data pisma', 'date', { g: 'Dokument', def: todayIso }),
      ...clientFields(),
      F('inv_no', 'Nr faktury', 'text', { g: 'Faktura' }), F('inv_date', 'Data faktury', 'date', { g: 'Faktura' }), F('due_date', 'Termin płatności faktury', 'date', { g: 'Faktura' }), F('amount', 'Kwota do zapłaty (SEK)', 'number', { g: 'Faktura' }),
      F('fee', 'Opłata za przypomnienie (SEK)', 'number', { g: 'Faktura', def: () => 60 }), F('interest', 'Odsetki za zwłokę (SEK)', 'number', { g: 'Faktura', def: () => 0 }),
      F('pay_by', 'Nowy termin zapłaty', 'date', { g: 'Faktura', def: () => plusDays(todayIso(), 10) }),
      F('extra', 'Dodatkowy komentarz (opcjonalnie)', 'textarea', { g: 'Faktura', full: true })
    ],
    build(d, lang, cfg) {
      const { t, money: m, date } = ctx(lang); cfg = cfg || {}; const co = cfg.company || {};
      const total = num(d.amount) + num(d.fee) + num(d.interest);
      return [
        { type: 'title', title: t('rem_title'), sub: t('rem_sub'), meta: [[t('rem_ref'), d.no], [t('date'), date(d.date)]] },
        { type: 'lines', items: [d.client_name, d.client_address, d.client_email].filter(Boolean) },
        { type: 'spacer', h: 8 }, { type: 'p', text: t('rem_intro') },
        { type: 'table', head: [t('inv_no'), t('inv_date'), t('due_date'), t('inv_amount')], widths: [24, 24, 24, 28], align: ['l', 'l', 'l', 'r'], rows: [[d.inv_no, date(d.inv_date), date(d.due_date), m(d.amount)]] },
        { type: 'spacer', h: 8 },
        { type: 'money', rows: [[t('inv_amount'), m(d.amount)], [t('rem_fee'), m(d.fee)], [t('rem_interest'), m(d.interest)], [t('rem_total'), m(total), true], [t('rem_pay_by'), date(d.pay_by), true]], unit: '' },
        d.extra ? { type: 'p', text: d.extra } : null,
        { type: 'h', text: t('s_paydet') },
        { type: 'kv', rows: [[t('bankgiro'), co.bankgiro || ''], [t('iban'), co.iban || ''], [t('pay_ref'), d.inv_no || d.no]] },
        { type: 'spacer', h: 6 }, { type: 'p', text: t('rem_after') }
      ].filter(Boolean);
    }
  };

  // ===================== PROTOKÓŁ ZE SPOTKANIA =====================
  T.minutes = {
    id: 'minutes', cat: 'pisma', icon: '🗒️', num: 'MIN', title: 'Protokół ze spotkania', desc: 'Mötesprotokoll – uczestnicy, ustalenia i zadania z terminami',
    fields: [
      ...docHead('Nr spotkania'), F('time', 'Godzina', 'text', { g: 'Dokument' }), F('location', 'Miejsce', 'text', { g: 'Dokument' }),
      F('project_name', 'Projekt', 'text', { g: 'Dokument' }), F('chair', 'Prowadzący', 'text', { g: 'Dokument' }), F('minutes_by', 'Protokolant', 'text', { g: 'Dokument' }), F('next', 'Następne spotkanie', 'text', { g: 'Dokument' }),
      F('attendees', 'Uczestnicy', 'rows', { g: 'Uczestnicy', full: true, cols: [{ k: 'name', label: 'Imię i nazwisko', w: 38 }, { k: 'company', label: 'Firma', w: 32 }, { k: 'role', label: 'Funkcja', w: 30 }], def: () => [{}, {}, {}] }),
      F('agenda', 'Porządek i ustalenia', 'rows', { g: 'Ustalenia', full: true, cols: [{ k: 'item', label: 'Temat', w: 30 }, { k: 'decision', label: 'Dyskusja / ustalenia', type: 'textarea', w: 70 }], def: () => [{}, {}] }),
      F('actions', 'Zadania do wykonania', 'rows', { g: 'Zadania', full: true, cols: [{ k: 'action', label: 'Zadanie', type: 'textarea', w: 46 }, { k: 'owner', label: 'Odpowiedzialny', w: 22 }, { k: 'due', label: 'Termin', type: 'date', w: 17 }, { k: 'status', label: 'Status', w: 15 }], def: () => [{}] }),
      F('notes', 'Uwagi', 'textarea', { g: 'Uwagi', full: true })
    ],
    build(d, lang) {
      const { t, date } = ctx(lang); const nz = a => (a || []).filter(r => Object.values(r).some(v => String(v || '').trim()));
      const blocks = [
        { type: 'title', title: t('min_title'), sub: d.project_name || '', meta: [[t('min_no'), d.no], [t('date'), date(d.date)], [t('time'), d.time]] },
        { type: 'kv', cols: 2, rows: [[t('s_project'), d.project_name], [t('location'), d.location], [t('chair'), d.chair], [t('minutes_by'), d.minutes_by], [t('next_meeting'), d.next]] },
        { type: 'h', text: t('s_attendees') },
        { type: 'table', head: [t('name'), t('company_l'), t('role')], widths: [38, 32, 30], align: ['l', 'l', 'l'], rows: nz(d.attendees).map(r => [r.name, r.company, r.role]) },
        { type: 'h', text: t('s_agenda') },
        { type: 'table', head: [t('c_no'), t('item'), t('decision')], widths: [6, 28, 66], align: ['c', 'l', 'l'], rows: nz(d.agenda).map((r, i) => [String(i + 1), r.item, r.decision]) },
        { type: 'h', text: t('s_actions') },
        { type: 'table', head: [t('c_no'), t('action'), t('owner'), t('due'), t('status')], widths: [6, 42, 20, 16, 16], align: ['c', 'l', 'l', 'l', 'l'], rows: nz(d.actions).map((r, i) => [String(i + 1), r.action, r.owner, date(r.due), r.status]) }
      ];
      if (String(d.notes || '').trim()) blocks.push({ type: 'h', text: t('s_notes') }, { type: 'box', paras: lines(d.notes) });
      blocks.push({ type: 'spacer', h: 8 }, sigBlock(t, t('taken_by'), t('approved_by')));
      return blocks;
    }
  };

  // ===================== ZLECENIE PRACY =====================
  const safetyItems = ['ppe', 'risk', 'hot', 'height', 'power', 'cordon'];
  T.workorder = {
    id: 'workorder', cat: 'pisma', icon: '🛠️', num: 'WO', title: 'Zlecenie pracy', desc: 'Arbetsorder – wewnętrzne zlecenie dla brygady z materiałami i wymogami BHP',
    fields: [
      ...docHead('Nr zlecenia'), F('project_name', 'Projekt', 'text', { g: 'Projekt' }), F('site_address', 'Adres budowy', 'text', { g: 'Projekt' }), F('site_mgr', 'Kierownik budowy', 'text', { g: 'Projekt' }), F('issued_by', 'Wystawił', 'text', { g: 'Projekt' }),
      F('assigned', 'Wykonawca / brygada', 'text', { g: 'Zlecenie' }), F('start', 'Data rozpoczęcia', 'date', { g: 'Zlecenie' }), F('end', 'Data zakończenia', 'date', { g: 'Zlecenie' }), F('hours', 'Szacowane godziny', 'number', { g: 'Zlecenie' }),
      F('priority', 'Priorytet', 'select', { g: 'Zlecenie', opts: [['low', 'Niski'], ['normal', 'Normalny'], ['high', 'Wysoki'], ['urgent', 'Pilny']], def: () => 'normal' }),
      F('description', 'Opis prac', 'textarea', { g: 'Zlecenie', full: true, rows: 6 }),
      F('materials', 'Wymagane materiały', 'rows', { g: 'Materiały', full: true, cols: [{ k: 'item', label: 'Pozycja', w: 50 }, { k: 'qty', label: 'Ilość', type: 'number', w: 12 }, { k: 'unit', label: 'Jedn.', w: 12 }, { k: 'notes', label: 'Uwagi', w: 26 }], def: () => [{}] }),
      F('safety', 'Bezpieczeństwo', 'checks', { g: 'BHP', full: true, opts: [['ppe', 'Środki ochrony indywidualnej'], ['risk', 'Ocena ryzyka wykonana'], ['hot', 'Zezwolenie na prace gorące'], ['height', 'Prace na wysokości – zabezpieczenie'], ['power', 'Instalacja bez napięcia'], ['cordon', 'Teren wygrodzony']], def: () => ['ppe', 'risk'] }),
      F('instr', 'Szczególne instrukcje', 'textarea', { g: 'BHP', full: true })
    ],
    build(d, lang) {
      const { t, date, n } = ctx(lang); const nz = a => (a || []).filter(r => Object.values(r).some(v => String(v || '').trim()));
      const pr = { low: 'p_low', normal: 'p_normal', high: 'p_high', urgent: 'p_urgent' };
      const blocks = [
        { type: 'title', title: t('wo_title'), sub: t('wo_sub'), meta: [[t('wo_no'), d.no], [t('date'), date(d.date)]] },
        { type: 'h', text: t('s_project') }, { type: 'kv', cols: 2, rows: [[t('s_project'), d.project_name], [t('site_address'), d.site_address], [t('site_mgr'), d.site_mgr], [t('issued_by'), d.issued_by]] },
        { type: 'h', text: t('s_assign') }, { type: 'kv', cols: 2, rows: [[t('assigned_to'), d.assigned], [t('priority'), t(pr[d.priority] || 'p_normal')], [t('start_date'), date(d.start)], [t('end_date'), date(d.end)], [t('est_hours'), d.hours ? n(d.hours) : '']] },
        { type: 'h', text: t('s_work_desc') }, { type: 'box', paras: lines(d.description) },
        { type: 'h', text: t('s_mat_req') }, { type: 'table', head: [t('mat_item'), t('c_qty'), t('c_unit'), t('notes_l')], widths: [50, 12, 12, 26], align: ['l', 'r', 'c', 'l'], rows: nz(d.materials).map(r => [r.item, r.qty, r.unit, r.notes]) },
        { type: 'h', text: t('s_safety') }, checksFrom(t, d, 'safety', safetyItems)
      ];
      if (String(d.instr || '').trim()) blocks.push({ type: 'h', text: t('s_instr') }, { type: 'box', paras: lines(d.instr) });
      blocks.push({ type: 'spacer', h: 8 }, sigBlock(t, t('issued_by'), t('received_by')));
      return blocks;
    }
  };

  // ===================== RAPORT DZIENNY =====================
  const drSafety = ['noinc', 'inc', 'round', 'toolbox', 'insp', 'photos'];
  T.dailyreport = {
    id: 'dailyreport', cat: 'pisma', icon: '📋', num: 'DR', title: 'Raport dzienny z budowy', desc: 'Dagrapport – pogoda, personel, sprzęt, wykonane prace, problemy',
    fields: [
      F('no', 'Nr raportu', 'text', { g: 'Dokument' }), F('date', 'Data', 'date', { g: 'Dokument', def: todayIso }), F('project_name', 'Projekt', 'text', { g: 'Dokument' }), F('site_address', 'Adres budowy', 'text', { g: 'Dokument' }), F('site_mgr', 'Kierownik budowy', 'text', { g: 'Dokument' }), F('prepared', 'Sporządził', 'text', { g: 'Dokument' }),
      F('weather', 'Pogoda', 'checks', { g: 'Pogoda', full: true, opts: [['sun', 'Słonecznie'], ['cloud', 'Pochmurno'], ['rain', 'Deszcz'], ['snow', 'Śnieg / lód'], ['wind', 'Wiatr'], ['stop', 'Praca wstrzymana przez pogodę']], def: () => [] }), F('temp', 'Temperatura', 'text', { g: 'Pogoda' }),
      F('manpower', 'Personel na budowie', 'rows', { g: 'Personel i sprzęt', full: true, cols: [{ k: 'name', label: 'Imię i nazwisko', w: 30 }, { k: 'role', label: 'Funkcja', w: 22 }, { k: 'company', label: 'Firma', w: 22 }, { k: 'from', label: 'Od', w: 8 }, { k: 'to', label: 'Do', w: 8 }, { k: 'hours', label: 'Godz.', type: 'number', w: 10 }], def: () => [{}, {}] }),
      F('equipment', 'Sprzęt na budowie', 'rows', { g: 'Personel i sprzęt', full: true, cols: [{ k: 'name', label: 'Sprzęt', w: 50 }, { k: 'qty', label: 'Ilość', type: 'number', w: 15 }, { k: 'hours', label: 'Godz.', type: 'number', w: 15 }, { k: 'notes', label: 'Uwagi', w: 20 }], def: () => [{}] }),
      F('done', 'Wykonane prace', 'textarea', { g: 'Prace', full: true, rows: 6 }),
      F('deliveries', 'Dostarczone materiały', 'rows', { g: 'Prace', full: true, cols: [{ k: 'material', label: 'Materiał', w: 40 }, { k: 'qty', label: 'Ilość', w: 12 }, { k: 'supplier', label: 'Dostawca', w: 24 }, { k: 'note', label: 'Nr WZ', w: 24 }], def: () => [{}] }),
      F('issues', 'Problemy, opóźnienia, odchylenia', 'textarea', { g: 'Prace', full: true }),
      F('safety', 'Bezpieczeństwo i jakość', 'checks', { g: 'BHP', full: true, opts: [['noinc', 'Brak wypadków i zdarzeń'], ['inc', 'Zgłoszono wypadek / zdarzenie'], ['round', 'Obchód BHP wykonany'], ['toolbox', 'Instruktaż BHP przeprowadzony'], ['insp', 'Kontrola jakości wykonana'], ['photos', 'Zdjęcia wykonane']], def: () => ['noinc'] }),
      F('tomorrow', 'Plan na następny dzień', 'textarea', { g: 'BHP', full: true })
    ],
    build(d, lang) {
      const { t, date, n } = ctx(lang); const nz = a => (a || []).filter(r => Object.values(r).some(v => String(v || '').trim()));
      const wmap = { sun: 'w_sun', cloud: 'w_cloud', rain: 'w_rain', snow: 'w_snow', wind: 'w_wind', stop: 'w_stop' };
      const blocks = [
        { type: 'title', title: t('dr_title'), sub: '', meta: [[t('dr_no'), d.no], [t('date'), date(d.date)], [t('weekday'), weekday(d.date, lang)]] },
        { type: 'kv', cols: 2, rows: [[t('s_project'), d.project_name], [t('site_address'), d.site_address], [t('site_mgr'), d.site_mgr], [t('prepared_by'), d.prepared]] },
        { type: 'h', text: t('s_weather') }, { type: 'checks', cols: 3, items: Object.keys(wmap).map(k => ({ text: t(wmap[k]), on: (d.weather || []).includes(k) })) }, { type: 'p', text: d.temp ? t('temperature') + ': ' + d.temp : '' },
        { type: 'h', text: t('s_manpower') }, { type: 'table', head: [t('name'), t('role'), t('company_l'), t('from'), t('to'), t('hours')], widths: [28, 20, 22, 9, 9, 12], align: ['l', 'l', 'l', 'c', 'c', 'r'], rows: nz(d.manpower).map(r => [r.name, r.role, r.company, r.from, r.to, r.hours]) },
        { type: 'h', text: t('s_equip') }, { type: 'table', head: [t('equipment'), t('c_qty'), t('hours'), t('notes_l')], widths: [50, 15, 15, 20], align: ['l', 'r', 'r', 'l'], rows: nz(d.equipment).map(r => [r.name, r.qty, r.hours, r.notes]) },
        { type: 'h', text: t('s_done') }, { type: 'box', paras: lines(d.done) },
        { type: 'h', text: t('s_deliv') }, { type: 'table', head: [t('materials'), t('c_qty'), t('supplier'), t('delivery_note')], widths: [40, 12, 24, 24], align: ['l', 'r', 'l', 'l'], rows: nz(d.deliveries).map(r => [r.material, r.qty, r.supplier, r.note]) },
        { type: 'h', text: t('s_issues') }, { type: 'box', paras: lines(d.issues) },
        { type: 'h', text: t('s_safq') }, checksFrom(t, d, 'safety', drSafety),
        { type: 'h', text: t('s_tomorrow') }, { type: 'box', paras: lines(d.tomorrow) },
        { type: 'spacer', h: 8 }, sigBlock(t, t('prepared_by'), t('site_mgr'))
      ];
      return blocks;
    }
  };

  const LIST = ['quotation', 'contract', 'subcontract', 'changeorder', 'handover', 'letter', 'reminder', 'minutes', 'workorder', 'dailyreport'].map(k => T[k]);
  return { T, LIST, ctx, fmtDate, fmtNum, money, todayIso, plusDays, lines };
});
