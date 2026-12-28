const fs = require('fs');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, ImageRun, Header, Footer, PageNumber, VerticalAlign, TableLayoutType } = D;
const NAVY = '232733', GOLD = 'B5800F', TINT = 'F6F0E2', GREY = '7A7A7A', LINE = 'BFBFBF';
const FONT = 'Arial';
const bd = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const BORDERS = { top: bd, bottom: bd, left: bd, right: bd };
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

function tr(text, o) { o = o || {}; return new TextRun({ text: String(text == null ? '' : text), font: FONT, size: o.size || 19, bold: o.bold, italics: o.italics, color: o.color }); }
function paras(text, o) {
  o = o || {};
  const ls = String(text == null ? '' : text).split('\n');
  return ls.map((l, i) => new Paragraph({ alignment: o.align, spacing: { after: o.after != null ? o.after : 40, before: o.before || 0 }, children: [tr(l, o)] }));
}
function cell(text, w, o) {
  o = o || {};
  return new TableCell({
    width: { size: w, type: WidthType.DXA }, borders: BORDERS, columnSpan: o.span, verticalAlign: VerticalAlign.CENTER,
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
    margins: o.compact ? { top: 10, bottom: 10, left: 70, right: 70 } : { top: 50, bottom: 50, left: 90, right: 90 },
    children: o.children || paras(text, { bold: o.bold, color: o.color, size: o.size, align: o.align, after: 0 })
  });
}
const AL = a => a === 'r' ? AlignmentType.RIGHT : a === 'c' ? AlignmentType.CENTER : AlignmentType.LEFT;

function build(blocks, o) {
  o = o || {}; const landscape = !!o.landscape; const co = o.company || {}; const t = o.t || (k => k);
  const PW = landscape ? 16838 : 11906, PH = landscape ? 11906 : 16838, M = 850;
  const W = PW - 2 * M;
  const out = []; let hn = 0;
  const logo = o.logoPath && fs.existsSync(o.logoPath) ? fs.readFileSync(o.logoPath) : null;

  const header = new Header({ children: [
    new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [Math.round(W * 0.4), W - Math.round(W * 0.4)], borders: { top: NONE, bottom: { style: BorderStyle.SINGLE, size: 18, color: GOLD }, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE }, rows: [new TableRow({ children: [
      new TableCell({ width: { size: Math.round(W * 0.4), type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, children: [new Paragraph({ children: logo ? [new ImageRun({ type: 'png', data: logo, transformation: { width: 84, height: 59 }, altText: { title: 'JR Pro Bygg', description: 'logo', name: 'logo' } })] : [tr('JR PRO BYGG', { bold: true, size: 28, color: NAVY })] })] }),
      new TableCell({ width: { size: W - Math.round(W * 0.4), type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, verticalAlign: VerticalAlign.CENTER, children: [
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [tr(co.name || 'JR Pro Bygg AB', { bold: true, size: 22, color: NAVY })] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [tr(co.address || '', { size: 16, color: '444444' })] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [tr([co.phone, co.email, co.web].filter(Boolean).join('  •  '), { size: 16, color: '444444' })] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [tr((o.orgLabel || 'Org. no.') + ': ' + (co.org || '') + '  •  ' + (o.vatLabel || 'VAT no.') + ': ' + (co.vat || ''), { size: 14, color: GREY })] })] })
    ] })] })] });
  const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, border: { top: { style: BorderStyle.SINGLE, size: 6, color: GOLD, space: 4 } }, children: [
    tr((co.name || 'JR Pro Bygg AB') + '  •  ' + (co.web || '') + '  •  ' + (o.pageLabel || 'Page') + ' ', { size: 14, color: GREY }),
    new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 14, color: GREY }), tr(' ' + (o.ofLabel || '/') + ' ', { size: 14, color: GREY }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 14, color: GREY })] })] });

  const tbl = (cols, rows) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED, rows });
  const split = (ws, total) => { const s = ws.reduce((a, b) => a + b, 0); const r = ws.map(x => Math.floor(x / s * total)); r[r.length - 1] += total - r.reduce((a, b) => a + b, 0); return r; };

  (blocks || []).forEach(b => {
    if (!b) return;
    switch (b.type) {
      case 'title': {
        const lw = Math.round(W * 0.62), rw = W - lw;
        out.push(tbl([lw, rw], [new TableRow({ children: [
          new TableCell({ width: { size: lw, type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, shading: { type: ShadingType.CLEAR, fill: NAVY, color: 'auto' }, margins: { top: 140, bottom: 140, left: 200, right: 120 }, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ spacing: { after: 20 }, children: [tr(b.title, { bold: true, size: 38, color: 'FFFFFF' })] })].concat(b.sub ? [new Paragraph({ spacing: { after: 0 }, children: [tr(b.sub, { size: 19, color: 'E8C766' })] })] : []) }),
          new TableCell({ width: { size: rw, type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, shading: { type: ShadingType.CLEAR, fill: TINT, color: 'auto' }, margins: { top: 100, bottom: 100, left: 160, right: 120 }, verticalAlign: VerticalAlign.CENTER, children: (b.meta || []).map(m => new Paragraph({ spacing: { after: 30 }, children: [tr(m[0] + ': ', { bold: true, size: 17, color: NAVY }), tr(m[1] || '__________', { size: 17 })] })) })
        ] })]), new Paragraph({ spacing: { after: 80 }, children: [] }));
        break; }
      case 'h': hn += b.plain ? 0 : 1; out.push(new Paragraph({ keepNext: true, spacing: { before: 280, after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: GOLD, space: 2 } }, children: (b.plain ? [] : [tr(hn + '. ', { bold: true, size: 23, color: GOLD })]).concat([tr(b.text, { bold: true, size: 23, color: NAVY })]) })); break;
      case 'p': if (b.text !== '' && b.text != null) out.push(...paras(b.text, { align: b.align === 'r' ? AlignmentType.RIGHT : undefined, bold: b.bold, after: 100 })); break;
      case 'note': out.push(...paras(b.text, { italics: true, size: 16, color: GREY, after: 80 })); break;
      case 'spacer': out.push(new Paragraph({ spacing: { after: Math.round((b.h || 8) * 15) }, children: [] })); break;
      case 'lines': (b.items || []).forEach((x, i) => out.push(new Paragraph({ spacing: { after: 20 }, children: [tr(x, { bold: b.bold1 && i === 0 })] }))); break;
      case 'kv': {
        const rows = b.rows || [];
        if (b.cols === 2) {
          const c = split([20, 30, 20, 30], W), trs = [];
          for (let i = 0; i < rows.length; i += 2) { const a = rows[i], d = rows[i + 1]; trs.push(new TableRow({ cantSplit: true, children: [cell(a[0], c[0], { bold: true, fill: TINT, color: NAVY, size: 17 }), cell(a[1], c[1]), cell(d ? d[0] : '', c[2], { bold: true, fill: TINT, color: NAVY, size: 17 }), cell(d ? d[1] : '', c[3])] })); }
          out.push(tbl(c, trs));
        } else { const c = split([28, 72], W); out.push(tbl(c, rows.map(r => new TableRow({ cantSplit: true, children: [cell(r[0], c[0], { bold: true, fill: TINT, color: NAVY, size: 17 }), cell(r[1], c[1])] })))); }
        out.push(new Paragraph({ spacing: { after: 60 }, children: [] })); break; }
      case 'table': {
        const c = split(b.widths || b.head.map(() => 1), W);
        const hdr = new TableRow({ tableHeader: true, cantSplit: true, children: b.head.map((h, i) => cell(h, c[i], { bold: true, fill: NAVY, color: 'FFFFFF', size: 16, align: AL(b.align && b.align[i]) })) });
        const body = (b.rows || []).map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, c[i], { align: AL(b.align && b.align[i]), fill: b.shade && b.shade[ri] ? 'ECECEC' : undefined, size: b.compact ? 15 : 17, compact: b.compact })) }));
        if (!body.length) body.push(new TableRow({ children: c.map(w => cell('', w)) }));
        const foot = (b.foot || []).map(fr => { let ci = 0; return new TableRow({ cantSplit: true, children: fr.map(x => { const span = (x && x.span) || 1, txt = (x && x.text != null) ? x.text : x; const w = c.slice(ci, ci + span).reduce((a, d) => a + d, 0); const al = AL(b.align && b.align[ci]); const neg = b.negCol === ci && String(txt).trim().startsWith('-'); ci += span; return cell(txt, w, { span: span > 1 ? span : undefined, bold: true, fill: TINT, align: span > 1 ? AlignmentType.LEFT : al, color: neg ? 'C00000' : undefined, size: b.compact ? 15 : 17, compact: b.compact }); }) }); });
        out.push(tbl(c, [hdr].concat(body, foot)), new Paragraph({ spacing: { after: 60 }, children: [] })); break; }
      case 'money': {
        const c = split([66, 34], W); out.push(tbl(c, (b.rows || []).map(r => new TableRow({ cantSplit: true, children: [cell(r[0], c[0], { bold: !!r[2], fill: r[2] ? TINT : undefined }), cell(r[1], c[1], { bold: !!r[2], fill: r[2] ? TINT : undefined, align: AlignmentType.RIGHT })] }))), new Paragraph({ spacing: { after: 60 }, children: [] })); break; }
      case 'bullets': (b.items || []).forEach(x => out.push(new Paragraph({ spacing: { after: 40 }, indent: { left: 360, hanging: 240 }, children: [tr('•  ', { bold: true, color: GOLD }), tr(x)] }))); break;
      case 'checks': {
        const n = b.cols || 2, c = split(Array(n).fill(1), W), items = b.items || [], trs = [];
        for (let i = 0; i < items.length; i += n) trs.push(new TableRow({ children: c.map((w, k) => { const it = items[i + k]; return new TableCell({ width: { size: w, type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, margins: { top: 30, bottom: 30, left: 60, right: 60 }, children: [new Paragraph({ spacing: { after: 0 }, children: [tr(it ? (it.on ? '☒  ' : '☐  ') + it.text : '')] })] }); }) }));
        out.push(tbl(c, trs), new Paragraph({ spacing: { after: 60 }, children: [] })); break; }
      case 'box': out.push(tbl([W], [new TableRow({ children: [new TableCell({ width: { size: W, type: WidthType.DXA }, borders: BORDERS, margins: { top: 100, bottom: 100, left: 140, right: 140 }, children: (b.paras && b.paras.length ? b.paras : ['']).flatMap(p => paras(p, { after: 60 })) })] })]), new Paragraph({ spacing: { after: 60 }, children: [] })); break;
      case 'sig': {
        const c = split([13, 37, 13, 37], W);
        const rows = [new TableRow({ children: [cell(b.left, c[0] + c[1], { span: 2, bold: true, fill: TINT, color: NAVY }), cell(b.right, c[2] + c[3], { span: 2, bold: true, fill: TINT, color: NAVY })] })];
        b.labels.forEach((l, i) => rows.push(new TableRow({ height: { value: i === 0 ? 800 : 420, rule: D.HeightRule.ATLEAST }, children: [cell(l, c[0], { bold: true, color: NAVY, size: 17 }), cell('', c[1]), cell(l, c[2], { bold: true, color: NAVY, size: 17 }), cell('', c[3])] })));
        out.push(new Paragraph({ keepNext: true, spacing: { after: 0 }, children: [] }), tbl(c, rows)); break; }
      case 'gantt': {
        const nw = b.weekLabels.length, fixed = [4, 22, 11, 9, 9, 5, 8, 6]; const wkw = Math.max(260, Math.min(420, Math.floor((W * 0.30) / Math.max(1, nw))));
        const fw = split(fixed, W - wkw * nw); const c = fw.concat(Array(nw).fill(wkw)); c[c.length - 1] += W - c.reduce((a, d) => a + d, 0);
        const hdr = new TableRow({ tableHeader: true, children: b.labels.map((l, i) => cell(l, c[i], { bold: true, fill: NAVY, color: 'FFFFFF', size: 14 })).concat(b.weekLabels.map((w, i) => new TableCell({ width: { size: c[8 + i], type: WidthType.DXA }, borders: BORDERS, shading: { type: ShadingType.CLEAR, fill: NAVY, color: 'auto' }, textDirection: D.TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT, margins: { top: 30, bottom: 30, left: 0, right: 0 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [tr(w, { size: 11, color: 'FFFFFF', bold: true })] })] }))) });
        const rows = b.rows.map(r => new TableRow({ cantSplit: true, children: [r.no, r.name, r.resp, r.start, r.end, r.days, r.status, r.pct].map((v, i) => cell(v, c[i], { size: 14, align: i === 0 || i === 5 ? AlignmentType.CENTER : (i === 7 ? AlignmentType.RIGHT : AlignmentType.LEFT), color: i === 6 && r.delay ? 'C00000' : undefined, bold: i === 6 && r.delay })).concat(r.active.map((a, i) => new TableCell({ width: { size: c[8 + i], type: WidthType.DXA }, borders: BORDERS, shading: a ? { type: ShadingType.CLEAR, fill: GOLD, color: 'auto' } : undefined, children: [new Paragraph({ spacing: { after: 0 }, children: [] })] }))) }));
        out.push(tbl(c, [hdr].concat(rows))); break; }
    }
  });
  return new Document({ creator: co.name || 'JR Pro Bygg AB', title: o.title || '', styles: { default: { document: { run: { font: FONT, size: 19 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: landscape ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, margin: { top: 1700, bottom: 1000, left: M, right: M, header: 500, footer: 450 } } }, headers: { default: header }, footers: { default: footer }, children: out }] });
}
async function toBuffer(blocks, o) { return Packer.toBuffer(build(blocks, o)); }
module.exports = { build, toBuffer };
