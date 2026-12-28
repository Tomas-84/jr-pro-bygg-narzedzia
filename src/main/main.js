const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const Strings = require('../shared/strings.js');
const Tpl = require('../shared/templates.js');
const Tools = require('../shared/tools.js');
const Render = require('../shared/render.js');
const DocxB = require('./docx-builder.js');
const XlsxB = require('./xlsx-builder.js');

const LOGO = path.join(__dirname, '..', '..', 'assets', 'logo.png');
const DEFAULT_ROOT = path.join(os.homedir(), 'Desktop', 'JR PRO Bygg AB');
const APP_DIR = 'Narzędzia JR PRO';
const OUT_DIR = 'Dokumenty wygenerowane';
const CAT_DIR = { umowy: 'Umowy', oferty: 'Oferty', pisma: 'Pisma', faktury: 'Faktury', kosztorysy: 'Kosztorysy', czas: 'Ewidencja czasu', budzety: 'Budżety', harmonogramy: 'Harmonogramy', raporty: 'Protokoły i raporty' };
const DEFAULT_SETTINGS = {
  company: { name: 'JR Pro Bygg AB', address: 'Bammarbodavägen 16 B, 184 91 Åkersberga, Sweden', org: '556963-4693', vat: 'SE556963469301', phone: '+46 73 516 45 01', email: 'info@jrpro.se', web: 'www.jrpro.se', bankgiro: '', iban: '' },
  defaults: { vat: 25, rotPct: 30, rotCap: 50000, normalHours: 8, otMult: 1.5, docLang: 'auto', uiLang: 'pl', invoiceNote: '' },
  counters: {}
};

let win, ROOT;
const bootFile = () => path.join(app.getPath('userData'), 'bootstrap.json');
function readJson(f, def) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return def; } }
function writeJson(f, v) { fs.mkdirSync(path.dirname(f), { recursive: true }); const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v, null, 2)); fs.renameSync(tmp, f); }
const dataDir = () => path.join(ROOT, APP_DIR, 'dane');
const settingsFile = () => path.join(dataDir(), 'settings.json');
function loadSettings() { const s = readJson(settingsFile(), {}); return { company: Object.assign({}, DEFAULT_SETTINGS.company, s.company), defaults: Object.assign({}, DEFAULT_SETTINGS.defaults, s.defaults), counters: s.counters || {} }; }
function saveSettings(s) { writeJson(settingsFile(), s); }
function initRoot() {
  ROOT = readJson(bootFile(), {}).root || DEFAULT_ROOT;
  ensureTree();
}
function ensureTree() {
  fs.mkdirSync(path.join(ROOT, APP_DIR, 'dane', 'zapisane'), { recursive: true });
  Object.values(CAT_DIR).forEach(d => fs.mkdirSync(path.join(ROOT, OUT_DIR, d), { recursive: true }));
  if (!fs.existsSync(settingsFile())) saveSettings(loadSettings());
}
const safeName = s => String(s || '').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
function uniquePath(p) { if (!fs.existsSync(p)) return p; const e = path.extname(p), b = p.slice(0, -e.length); for (let i = 2; i < 1000; i++) { const q = b + ' (' + i + ')' + e; if (!fs.existsSync(q)) return q; } return b + '-' + Date.now() + e; }
const logoUri = () => 'data:image/png;base64,' + fs.readFileSync(LOGO).toString('base64');
const withinRoot = p => { const r = path.resolve(ROOT) + path.sep, q = path.resolve(p); return q.startsWith(r) || q === path.resolve(ROOT); };

function history() { return readJson(path.join(dataDir(), 'historia.json'), []); }
function addHistory(e) { const h = history(); h.unshift(e); writeJson(path.join(dataDir(), 'historia.json'), h.slice(0, 300)); }

const PREFIX = { quotation: 'QUO', contract: 'CON', subcontract: 'SUB', changeorder: 'CO', handover: 'HC', reminder: 'REM', minutes: 'MIN', workorder: 'WO', dailyreport: 'DR', boq: 'BOQ', invoice: 'INV', letter: 'LTR' };
function counterKey(kind) { return kind + '-' + new Date().getFullYear(); }
function peek(kind) { const s = loadSettings(); const n = (s.counters[counterKey(kind)] || 0) + 1; return (PREFIX[kind] || kind.toUpperCase().slice(0, 3)) + '-' + new Date().getFullYear() + '-' + String(n).padStart(3, '0'); }
function next(kind) { const s = loadSettings(); const k = counterKey(kind); s.counters[k] = (s.counters[k] || 0) + 1; saveSettings(s); return (PREFIX[kind] || kind.toUpperCase().slice(0, 3)) + '-' + new Date().getFullYear() + '-' + String(s.counters[k]).padStart(3, '0'); }

// ---- budowanie bloków dla dowolnego dokumentu ----
function makeBlocks(kind, data, lang) {
  const s = loadSettings(); const cfg = { company: s.company, rotPct: s.defaults.rotPct, rotCap: s.defaults.rotCap, invoiceNote: s.defaults.invoiceNote };
  const tpl = Tpl.T[kind];
  if (tpl) return { blocks: tpl.build(data, lang, cfg), landscape: false };
  if (Tools[kind]) { const r = Tools[kind](data, lang, cfg); return { blocks: r.blocks, landscape: !!r.landscape }; }
  throw new Error('Nieznany typ dokumentu: ' + kind);
}
function renderOpts(lang, landscape) {
  const s = loadSettings(); const t = k => Strings.t(lang, k);
  return { company: s.company, logoPath: LOGO, logoSrc: logoUri(), landscape, t, orgLabel: t('orgnr'), vatLabel: t('vat_l'), pageLabel: t('page'), ofLabel: t('of') };
}
function fullHtml(blocks, o, forPdf) {
  const body = Render.render(blocks, o);
  return '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff}' + (forPdf ? '.jr-doc .dh{display:none !important}' : '') + '</style></head><body><div style="padding:' + (forPdf ? '0' : '12mm 14mm') + '">' + body + '</div></body></html>';
}
async function toPdf(blocks, o) {
  const tmp = path.join(app.getPath('temp'), 'jrpro-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.html');
  fs.writeFileSync(tmp, fullHtml(blocks, o, true), 'utf8');
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try {
    await w.loadFile(tmp);
    const co = o.company;
    const header = '<div style="width:100%;font-family:Arial;font-size:8px;padding:0 14mm;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #B5800F;-webkit-print-color-adjust:exact"><img src="' + o.logoSrc + '" style="height:42px;margin-bottom:3px"><div style="text-align:right;line-height:1.35;color:#444"><b style="font-size:11px;color:#232733">' + Render.esc(co.name) + '</b><br>' + Render.esc(co.address) + '<br>' + Render.esc([co.phone, co.email, co.web].filter(Boolean).join('  •  ')) + '<br><span style="color:#7A7A7A;font-size:7px">' + Render.esc(o.orgLabel) + ': ' + Render.esc(co.org) + '  •  ' + Render.esc(o.vatLabel) + ': ' + Render.esc(co.vat) + '</span></div></div>';
    const footer = '<div style="width:100%;font-family:Arial;font-size:7px;color:#7A7A7A;text-align:center;border-top:1px solid #B5800F;padding-top:3px;margin:0 14mm">' + Render.esc(co.name) + '  •  ' + Render.esc(co.web) + '  •  ' + Render.esc(o.pageLabel) + ' <span class="pageNumber"></span> ' + Render.esc(o.ofLabel) + ' <span class="totalPages"></span></div>';
    return await w.webContents.printToPDF({ landscape: !!o.landscape, pageSize: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: header, footerTemplate: footer, margins: { top: 0.98, bottom: 0.55, left: 0.55, right: 0.55 } });
  } finally { w.destroy(); fs.unlink(tmp, () => { }); }
}

function targetDir(category, opts) {
  if (opts && opts.folder) { if (!withinRoot(opts.folder)) throw new Error('Folder poza głównym katalogiem'); fs.mkdirSync(opts.folder, { recursive: true }); return opts.folder; }
  const d = path.join(ROOT, OUT_DIR, CAT_DIR[category] || 'Pisma'); fs.mkdirSync(d, { recursive: true }); return d;
}

function createBackup(destDir) {
  const AdmZip = require('adm-zip'); const z = new AdmZip();
  const out = path.join(ROOT, OUT_DIR), dane = path.join(ROOT, APP_DIR, 'dane');
  if (fs.existsSync(out)) z.addLocalFolder(out, OUT_DIR);
  if (fs.existsSync(dane)) z.addLocalFolder(dane, path.join(APP_DIR, 'dane'));
  const d = new Date(), stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
  fs.mkdirSync(destDir, { recursive: true });
  const p = uniquePath(path.join(destDir, 'JR-PRO-kopia-zapasowa-' + stamp + '.zip')); z.writeZip(p); return { path: p, size: fs.statSync(p).size, files: z.getEntries().filter(e => !e.isDirectory).length };
}
function registerIpc() {
  ipcMain.handle('backup:create', async (e, other) => {
    let dest = path.join(ROOT, 'Kopie zapasowe');
    if (other) { const r = await dialog.showOpenDialog(win, { title: ({ pl: 'Wybierz folder na kopię zapasową', en: 'Choose a folder for the backup', sv: 'Välj mapp för säkerhetskopian' })[loadSettings().defaults.uiLang] || 'Backup', properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths[0]) return null; dest = r.filePaths[0]; }
    return createBackup(dest);
  });
  ipcMain.handle('state:get', () => ({ root: ROOT, appDir: path.join(ROOT, APP_DIR), outDir: path.join(ROOT, OUT_DIR), settings: loadSettings(), defaultRoot: DEFAULT_ROOT, version: app.getVersion(), platform: process.platform }));
  ipcMain.handle('settings:save', (e, s) => { const cur = loadSettings(); const n = { company: Object.assign(cur.company, s.company || {}), defaults: Object.assign(cur.defaults, s.defaults || {}), counters: s.counters || cur.counters }; saveSettings(n); return n; });
  ipcMain.handle('root:choose', async () => {
    const r = await dialog.showOpenDialog(win, { title: ({ pl: 'Wybierz folder główny JR PRO Bygg AB', en: 'Choose the JR PRO Bygg AB main folder', sv: 'Välj huvudmapp för JR PRO Bygg AB' })[loadSettings().defaults.uiLang] || 'JR PRO Bygg AB', defaultPath: ROOT, properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    ROOT = r.filePaths[0]; writeJson(bootFile(), { root: ROOT }); ensureTree(); return ROOT;
  });
  ipcMain.handle('number:next', (e, kind) => next(kind));
  ipcMain.handle('number:peek', (e, kind) => peek(kind));
  ipcMain.handle('logo:uri', () => logoUri());
  ipcMain.handle('history:get', () => history());
  ipcMain.handle('preview', (e, { kind, data, lang }) => {
    const { blocks, landscape } = makeBlocks(kind, data, lang);
    return Render.render(blocks, renderOpts(lang, landscape));
  });
  ipcMain.handle('export', async (e, { kind, category, data, lang, formats, title, folder, name, xlsxData, meta }) => {
    const { blocks, landscape } = makeBlocks(kind, data, lang);
    const o = renderOpts(lang, landscape); o.title = title;
    const dir = targetDir(category, { folder });
    const base = safeName(name || title || kind) || kind;
    const written = [];
    for (const f of formats) {
      const p = uniquePath(path.join(dir, base + '.' + f));
      if (f === 'docx') fs.writeFileSync(p, await DocxB.toBuffer(blocks, o));
      else if (f === 'pdf') fs.writeFileSync(p, await toPdf(blocks, o));
      else if (f === 'xlsx') fs.writeFileSync(p, await XlsxB.build(kind, xlsxData || data, { company: o.company, t: o.t, logoPath: LOGO }));
      written.push(p);
    }
    addHistory({ at: new Date().toISOString(), kind, title: title || base, lang, files: written, meta: meta || {} });
    return written;
  });
  const savedDir = kind => path.join(dataDir(), 'zapisane', kind.replace(/[^a-z0-9_-]/gi, ''));
  ipcMain.handle('data:list', (e, kind) => {
    if (kind === 'klienci' || kind === 'projekty') return readJson(path.join(dataDir(), kind + '.json'), []);
    const d = savedDir(kind); if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => { const j = readJson(path.join(d, f), {}); return { id: f.slice(0, -5), title: j.title || f, savedAt: j.savedAt, lang: j.lang }; }).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  });
  ipcMain.handle('data:load', (e, kind, id) => readJson(path.join(savedDir(kind), safeName(id) + '.json'), null));
  ipcMain.handle('data:save', (e, kind, payload) => {
    if (kind === 'klienci' || kind === 'projekty') { writeJson(path.join(dataDir(), kind + '.json'), payload); return true; }
    const d = savedDir(kind); fs.mkdirSync(d, { recursive: true });
    const id = payload.id ? safeName(payload.id) : (safeName(payload.title || kind) + '-' + Date.now().toString(36));
    writeJson(path.join(d, id + '.json'), Object.assign({}, payload, { id, savedAt: new Date().toISOString() })); return id;
  });
  ipcMain.handle('data:delete', (e, kind, id) => { const p = path.join(savedDir(kind), safeName(id) + '.json'); if (fs.existsSync(p)) fs.renameSync(p, p + '.usuniete'); return true; });
  ipcMain.handle('shell:open', (e, p) => { if (!withinRoot(p)) return 'denied'; return shell.openPath(p); });
  ipcMain.handle('shell:show', (e, p) => { if (withinRoot(p)) shell.showItemInFolder(p); });
  ipcMain.handle('update:open', () => UPD_URL ? shell.openExternal(UPD_URL) : null);
  ipcMain.handle('folder:open', (e, which) => { const p = which === 'out' ? path.join(ROOT, OUT_DIR) : which === 'app' ? path.join(ROOT, APP_DIR) : ROOT; fs.mkdirSync(p, { recursive: true }); return shell.openPath(p); });
}

// ---- automatyczne aktualizacje (aktywne tylko w zainstalowanej wersji z wbudowanym app-update.yml, tj. buildzie z GitHub Actions) ----
let UPD_URL = null;
function setupUpdates() {
  try {
    if (!app.isPackaged) return;
    const yml = path.join(process.resourcesPath, 'app-update.yml'); if (!fs.existsSync(yml)) return;
    const txt = fs.readFileSync(yml, 'utf8'); const o = (txt.match(/owner:\s*(\S+)/) || [])[1], r = (txt.match(/repo:\s*(\S+)/) || [])[1];
    if (o && r) UPD_URL = 'https://github.com/' + o + '/' + r + '/releases/latest';
    const au = require('electron-updater').autoUpdater; au.autoDownload = false; au.autoInstallOnAppQuit = true;
    au.on('update-available', info => { if (win) win.webContents.send('update:available', { version: info.version, url: UPD_URL, canInstall: process.platform === 'win32' }); });
    au.on('update-downloaded', () => { au.quitAndInstall(); });
    au.on('error', e => { if (win) win.webContents.send('update:error', String(e && e.message || e)); });
    ipcMain.handle('update:install', async () => { try { await au.downloadUpdate(); } catch (e) { return String(e.message || e); } return null; });
    setTimeout(() => au.checkForUpdates().catch(() => { }), 4000);
  } catch (e) { /* aktualizacje są opcjonalne */ }
}
function createWindow() {
  win = new BrowserWindow({ width: 1360, height: 860, minWidth: 1000, minHeight: 640, title: 'JR PRO Bygg', backgroundColor: '#f4f1ea', icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
}
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    initRoot(); registerIpc();
    if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }])); else Menu.setApplicationMenu(null);
    createWindow(); setupUpdates();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
