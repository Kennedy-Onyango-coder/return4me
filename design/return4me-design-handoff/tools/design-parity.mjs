// Design parity check: screenshots each mockup reference state and the matching live route,
// then compares them pixel by pixel at 1440px and 390px.
//
// Usage (from the repo root, after `npm run build`):
//   node design/return4me-design-handoff/tools/design-parity.mjs [--only Browse] [--max 0.02]
//
// Needs the `playwright` dev dependency (npx playwright install chromium) and internet access for
// Google Fonts, so run it in CI (GitHub Actions) or locally, not in an offline sandbox.
//
// Live states are made to show the mockup's sample data by mocking the API in
// parity.config.mjs (same folder). Each state there provides: route (path), setup(page) run
// before navigation (mock API responses with page.route, set auth cookies), after(page) run
// after load (click to the right tab or step), and mask / refMask: selectors whose content may
// differ (QR codes, live timestamps). Masks must be small; never mask a whole section.
//
// hideChrome: true (per state, opt-in) removes `header` and `footer` from BOTH the reference
// page and the live page before the screenshot, on that state only. It exists for the surfaces
// that can only be reached while signed in (Report lost, Report found): the artboard paints the
// PUBLIC navbar, while the app has to paint its signed-in one, so the band would otherwise be
// compared as content and swamp the measurement of the card the state is actually about. It is
// a scoped display:none on two landmarks, not a mask: nothing inside the page is obscured, the
// nav and the footer keep their own parity coverage on Home, and every other state keeps its
// chrome. Use it only where the page is signed-in-only, and never to hide a content section.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACK = path.resolve(HERE, '..');
const ROOT = process.cwd();
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const MAX = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : 0.02; // 2% of pixels
const OUT = path.join(ROOT, 'artifacts', 'design-parity');
fs.mkdirSync(OUT, { recursive: true });

const states = JSON.parse(fs.readFileSync(path.join(PACK, 'reference', 'states.json'), 'utf8'))
  .filter(s => !only || s.board === only || s.id === only);
const config = (await import(pathToFileURL(path.join(HERE, 'parity.config.mjs')).href)).default;

// 1. Static server for the reference pages (/assets comes from the repo's public/ folder).
// It steps past a port an earlier run left held rather than dying on EADDRINUSE.
const types = { '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.js': 'text/javascript' };
const refServer = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = p.startsWith('/assets/') ? path.join(ROOT, 'public', p) : path.join(PACK, 'reference', 'html', p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const REF = `http://127.0.0.1:${await new Promise((resolve, reject) => {
  let port = 4291;
  const attempt = () => {
    refServer.once('error', (err) => {
      if (err.code === 'EADDRINUSE' && port < 4291 + 40) { port += 1; setTimeout(attempt, 0); }
      else reject(err);
    });
    refServer.listen(port, '127.0.0.1', () => resolve(port));
  };
  attempt();
})}`;

// 2. The live app: the production build out of dist/, served in-process with an
// SPA fallback, unless PARITY_BASE_URL is given. Serving dist/ directly (the
// same way artifacts/dumpbox.mjs does) means a parity run never depends on a
// `vite preview` child process coming up, being reachable, or exiting: the
// server lives and dies with this script.
const DIST = path.join(ROOT, 'dist');
let liveServer;
let LIVE = process.env.PARITY_BASE_URL || '';
if (!process.env.PARITY_BASE_URL) {
  liveServer = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(DIST, p);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  // Step past a port a previous run left held, instead of dying on EADDRINUSE —
  // and follow the port that was actually bound. Navigating to the hard-coded
  // 4292 after stepping to 4293 asked a closed port for every live page and
  // reported sixteen states as failures ("net::ERR_CONNECTION_REFUSED") that
  // were really one stale listener.
  const boundPort = await new Promise((resolve, reject) => {
    let port = 4292;
    const attempt = () => {
      liveServer.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && port < 4292 + 40) { port += 1; setTimeout(attempt, 0); }
        else reject(err);
      });
      liveServer.listen(port, '127.0.0.1', () => resolve(liveServer.address().port));
    };
    attempt();
  });
  LIVE = `http://127.0.0.1:${boundPort}`;
}

const FREEZE = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}';
// The documented `hideChrome` option: two landmarks, mode-scoped to the state that asked for it.
const HIDE_CHROME = 'header,footer{display:none!important}';
const browser = await chromium.launch();
const results = [];

async function shot(url, width, cfg = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  if (cfg.setup) await cfg.setup(page, { width });
  await page.goto(url, { waitUntil: 'networkidle' });
  if (cfg.after) await cfg.after(page, { width });
  // A hook that clicks leaves the pointer on a tile, and the live page's
  // `.tile:hover{transform:translateY(-2px)}` then lifts that one card 2px while
  // the drawing stays put — a hover nobody is looking at. Park the pointer in
  // the corner before measuring.
  await page.mouse.move(0, 0);
  // Before the freeze and before the scroll walk, so the layout the screenshot
  // sees is the layout a visitor scrolling the page would see.
  if (cfg.hideChrome) await page.addStyleTag({ content: HIDE_CHROME });
  await page.addStyleTag({ content: FREEZE });
  await page.evaluate(() => document.fonts.ready);
  // Walk the whole page before capturing. The artboard ships every image
  // eagerly, while the app lazy-loads the below-the-fold ones, so without this
  // walk a full-page screenshot can catch those panels still empty and report a
  // difference that no visitor would ever see. The walk is identical on both
  // pages and changes no threshold — it only makes sure decoded pixels exist.
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    await Promise.all([...document.images].map((img) => (img.complete ? null : img.decode().catch(() => null))));
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 150));
  });
  await page.waitForTimeout(300);
  const buf = await page.screenshot({ fullPage: true, mask: (cfg.mask || []).map(s => page.locator(s)), maskColor: '#FF00FF' });
  await ctx.close();
  return buf;
}

// Pixel diff inside the browser (no extra npm packages).
async function diff(a, b) {
  const page = await browser.newPage();
  const r = await page.evaluate(async ([a, b]) => {
    const load = (src) => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
    const get = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = get(ia), db = get(ib);
    const out = new OffscreenCanvas(w, h), ox = out.getContext('2d'), od = ox.createImageData(w, h);
    let bad = 0;
    // Where the mismatch sits, not only how much of it there is: a ratio alone
    // sends you hunting a whole 2500px page for a 40px cause.
    const rowBad = new Uint32Array(h);
    for (let i = 0; i < da.length; i += 4) {
      const masked = (da[i] === 255 && da[i + 1] === 0 && da[i + 2] === 255) || (db[i] === 255 && db[i + 1] === 0 && db[i + 2] === 255);
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      const off = !masked && d > 48;
      if (off) { bad++; rowBad[i / 4 / w | 0]++; }
      const g = (da[i] + da[i + 1] + da[i + 2]) / 3;
      od.data[i] = off ? 255 : g * 0.3 + 178; od.data[i + 1] = off ? 0 : g * 0.3 + 178; od.data[i + 2] = off ? 60 : g * 0.3 + 178; od.data[i + 3] = 255;
    }
    // 60px bands: tall enough to hold a line of text, short enough to point at one.
    const BAND = 60, bands = [];
    for (let y0 = 0; y0 < h; y0 += BAND) {
      const y1 = Math.min(h, y0 + BAND);
      let sum = 0;
      for (let y = y0; y < y1; y++) sum += rowBad[y];
      bands.push({ y0, y1, pct: (sum / (w * (y1 - y0))) * 100 });
    }
    bands.sort((a, b) => b.pct - a.pct);
    ox.putImageData(od, 0, 0);
    const blob = await out.convertToBlob({ type: 'image/png' });
    const png = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    return { ratio: bad / (w * h), heightA: ia.height, heightB: ib.height, bands: bands.slice(0, 3).map(b => `y=${b.y0}-${b.y1} ${b.pct.toFixed(1)}%`), png };
  }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')]);
  await page.close();
  return r;
}

for (const s of states) {
  const c = config[s.id];
  if (!c) { results.push({ id: s.id, status: 'NOT MAPPED', note: 'add this state to parity.config.mjs' }); continue; }
  if (c.skip) { results.push({ id: s.id, status: 'SKIPPED', note: c.skip }); continue; }
  for (const width of [1440, 390]) {
    const ref = await shot(`${REF}/${s.id}.html`, width, { mask: c.refMask || c.mask, hideChrome: c.hideChrome });
    const live = await shot(LIVE + c.route, width, c);
    const d = await diff(ref, live);
    const tag = `${s.id}@${width}`;
    fs.writeFileSync(path.join(OUT, tag + '.ref.png'), ref);
    fs.writeFileSync(path.join(OUT, tag + '.live.png'), live);
    fs.writeFileSync(path.join(OUT, tag + '.diff.png'), Buffer.from(d.png.split(',')[1], 'base64'));
    const status = d.ratio <= MAX && Math.abs(d.heightA - d.heightB) <= 8 ? 'PASS' : 'FAIL';
    // A failed state keeps the reason the config recorded for it, and gains the
    // three worst 60px bands, so the report says WHAT is off and WHERE it is.
    const note = status === 'FAIL' ? [c.note, `worst bands ${d.bands.join(' · ')}`].filter(Boolean).join(' — ') : undefined;
    results.push({ id: tag, status, diff: (d.ratio * 100).toFixed(2) + '%', height: `${d.heightA} ref / ${d.heightB} live`, note });
  }
}

await browser.close();
refServer.close();
liveServer?.close();
refServer.closeAllConnections?.();
liveServer?.closeAllConnections?.();

const rows = results.map(r => `<tr class="${r.status}"><td>${r.id}</td><td>${r.status}</td><td>${r.diff || ''}</td><td>${r.height || r.note || ''}${r.note && r.height ? `<br><span class="note">${r.note}</span>` : ''}</td><td>${r.diff ? `<a href="${r.id}.ref.png">mockup</a> · <a href="${r.id}.live.png">live</a> · <a href="${r.id}.diff.png">diff</a>` : ''}</td></tr>`).join('');
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset=utf-8><title>Design parity</title><style>body{font:14px system-ui;margin:24px}td,th{padding:6px 10px;border-bottom:1px solid #ddd}.FAIL td:nth-child(2){color:#B42318;font-weight:700}.PASS td:nth-child(2){color:#16834A;font-weight:700}.note{color:#56655C;font-size:12.5px}</style><h1>Design parity (max ${(MAX * 100).toFixed(1)}% pixels)</h1><table><tr><th>State</th><th>Result</th><th>Pixels off</th><th>Height / why</th><th>Images</th></tr>${rows}</table>`);
console.table(results);
const failed = results.filter(r => r.status === 'FAIL' || r.status === 'NOT MAPPED');
console.log(`\nReport: artifacts/design-parity/index.html. ${failed.length} state(s) failing or unmapped.`);
process.exit(failed.length ? 1 : 0);
