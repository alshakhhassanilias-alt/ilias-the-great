// The desktop shell: a window of its own for the game, files served from the disk, saves mirrored to real files.
// Nothing here talks to the internet.
const { app, BrowserWindow, protocol, ipcMain, shell, Menu, powerSaveBlocker, screen } = require('electron');
const fs = require('fs'), path = require('path');
const DEV = !app.isPackaged, arg = n => process.argv.find(a => a === '--' + n || a.startsWith('--' + n + '=')), val = n => arg(n)?.split('=')[1];
const ROOT = DEV ? path.join(__dirname, '..') : path.join(process.resourcesPath, 'game'), SCHEME = 'game', HOME = SCHEME + '://sadovoye/';
if (val('data')) app.setPath('userData', path.resolve(val('data')));
const DATA = app.getPath('userData'), SAVES = path.join(DATA, 'saves'), LOG = path.join(DATA, 'game.log'), CFG = path.join(DATA, 'window.json');
fs.mkdirSync(SAVES, { recursive: true });
// ---------- log: one file, kept small ----------
try { if (fs.statSync(LOG).size > 1e6) fs.renameSync(LOG, LOG + '.old'); } catch { }
const log = (...a) => { const s = new Date().toISOString() + ' ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n'; try { fs.appendFileSync(LOG, s); } catch { } if (DEV || arg('verbose')) process.stdout.write(s); };
process.on('uncaughtException', e => log('main error', String(e.stack || e)));
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
// written next to the target and swapped in, so a power cut never leaves half a file
const put = (f, s) => { const t = f + '.new', h = fs.openSync(t, 'w'); try { fs.writeSync(h, s); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(t, f); };
const cfg = { full: true, w: 1280, h: 720, ...readJ(CFG) }; const keepCfg = () => { try { put(CFG, JSON.stringify(cfg)); } catch (e) { log('window settings', String(e)); } };

// laptops with two graphics chips: ask for the fast one; never fall back to drawing without a graphics card because of an old blocklist
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) app.exit(0); /* at once: a polite quit still starts the graphics first, which took over a minute on a busy machine */ else app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
async function serve(q) {
  let p; try { p = decodeURIComponent(new URL(q.url).pathname); } catch { return new Response('bad address', { status: 400 }); }
  if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(ROOT, p)), rel = path.relative(ROOT, f);
  if (rel.startsWith('..') || path.isAbsolute(rel) || !/^(index\.html$|(js|css|assets|vendor|licenses)[\\/])/.test(rel)) return new Response('not here', { status: 404 });
  try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } }); } catch (e) { log('missing file', rel, e.code || String(e)); return new Response('not here', { status: 404 }); }
}

// ---------- saves: the newest plus six older ones per kind ----------
const KINDS = { 'sadovoye-story': 'story', sadovoye: 'settings' }, fileOf = (k, i) => path.join(SAVES, KINDS[k] + (i ? '.' + i : '') + '.json'), lastTurn = {};
ipcMain.on('save', (e, k, s) => {
  if (!KINDS[k] || typeof s !== 'string' || s.length > 5e6) return; try { JSON.parse(s); } catch { return; }
  try { if (k === 'sadovoye-story' && Date.now() - (lastTurn[k] || 0) > 300e3 && fs.existsSync(fileOf(k, 0))) { lastTurn[k] = Date.now(); for (let i = 5; i >= 0; i--) if (fs.existsSync(fileOf(k, i))) fs.copyFileSync(fileOf(k, i), fileOf(k, i + 1)); } put(fileOf(k, 0), s); } catch (x) { log('saving failed', k, String(x)); }
});
ipcMain.on('load', (e, k) => { let v = null; if (KINDS[k]) for (let i = 0; i < 7 && !v; i++) { const j = readJ(fileOf(k, i)); if (j) { if (i) log('used an older save', k, i); v = JSON.stringify(j); } } e.returnValue = v; /* set once: the first value is what gets sent */ });
ipcMain.on('log', (e, s) => log('game', String(s).slice(0, 2000)));
ipcMain.on('quit', () => { log('quit from the menu'); app.quit(); });
ipcMain.on('full', (e, on) => full(on)); ipcMain.on('isfull', e => { e.returnValue = !!win?.isFullScreen(); });
ipcMain.on('folder', () => shell.openPath(SAVES));
let awake = null; ipcMain.on('awake', (e, on) => { if (on && awake === null) awake = powerSaveBlocker.start('prevent-display-sleep'); else if (!on && awake !== null) { powerSaveBlocker.stop(awake); awake = null; } });

let win = null, falls = [];
function full(on) { if (!win) return; win.setFullScreen(on === undefined ? !win.isFullScreen() : !!on); }
function open() {
  const a = screen.getPrimaryDisplay().workAreaSize, w = Math.min(cfg.w, a.width), h = Math.min(cfg.h, a.height);
  win = new BrowserWindow({ width: w, height: h, minWidth: 800, minHeight: 480, show: false, backgroundColor: '#101215', title: 'Sadovoye', fullscreen: cfg.full && !arg('window'), fullscreenable: true, autoHideMenuBar: true, icon: DEV ? path.join(__dirname, 'build', 'icon.png') : undefined, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false, devTools: DEV || !!arg('dev') } });
  const wc = win.webContents; win.once('ready-to-show', () => win.show()); setTimeout(() => win && !win.isVisible() && win.show(), 4000);
  win.on('enter-full-screen', () => { cfg.full = true; keepCfg(); wc.send('full', true); }); win.on('leave-full-screen', () => { cfg.full = false; keepCfg(); wc.send('full', false); });
  win.on('resized', () => { if (!win.isFullScreen() && !win.isMaximized()) { [cfg.w, cfg.h] = win.getSize(); keepCfg(); } }); win.on('closed', () => { win = null; });
  wc.on('before-input-event', (e, k) => { if (k.type !== 'keyDown' || k.isAutoRepeat) return; if (k.key === 'F11' || k.key === 'Enter' && k.alt) { e.preventDefault(); full(); } else if (k.key === 'F12' && (DEV || arg('dev'))) wc.toggleDevTools(); });
  // the page never leaves the game; web links (map data credits) open in the normal browser
  wc.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); wc.on('will-navigate', (e, u) => { if (!u.startsWith(HOME)) { e.preventDefault(); if (/^https:\/\//.test(u)) shell.openExternal(u); } });
  wc.on('console-message', e => { if (e.level === 'error' || DEV && e.level !== 'debug') log('page', e.level, String(e.message).slice(0, 1500)); });
  wc.on('render-process-gone', (e, d) => { log('the game process ended', d); if (d.reason === 'clean-exit' || !win) return; falls = falls.filter(t => Date.now() - t < 120e3); falls.push(Date.now()); if (falls.length > 3) { log('giving up after four crashes in two minutes'); win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<body style="background:#101215;color:#eee;font:18px sans-serif;display:grid;place-content:center;height:100vh;margin:0;text-align:center"><h1>The game keeps stopping</h1><p>Your progress is safe. Update the graphics driver, then start the game again.<br>Details: ' + LOG.replace(/[<&]/g, '') + '</p>')); return; } setTimeout(() => win?.loadURL(HOME), 500); });
  win.on('unresponsive', () => log('not responding')); win.on('responsive', () => log('responding again'));
  win.loadURL(HOME + (val('query') ? '?' + val('query') : ''));
}
app.on('child-process-gone', (e, d) => log('a helper process ended', d));
app.on('web-contents-created', (e, wc) => { wc.session.setPermissionRequestHandler((w, p, cb) => cb(['pointerLock', 'fullscreen', 'keyboardLock'].includes(p))); });
app.whenReady().then(async () => {
  if (!app.hasSingleInstanceLock()) return; Menu.setApplicationMenu(null); protocol.handle(SCHEME, serve); log('start', app.getVersion(), process.platform, require('os').release(), 'electron ' + process.versions.electron); open();
  app.getGPUInfo('basic').then(i => log('graphics', (i.gpuDevice || []).map(g => ({ vendor: g.vendorId, device: g.deviceId, active: g.active, driver: g.driverVersion })))).catch(() => { });
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { try { win?.webContents.session.flushStorageData(); } catch { } });
