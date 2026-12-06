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
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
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
const types = { '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.js': 'text/javascript' };
const refServer = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = p.startsWith('/assets/') ? path.join(ROOT, 'public', p) : path.join(PACK, 'reference', 'html', p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(4291);

// 2. The live app (vite preview of the production build) unless PARITY_BASE_URL is given.
let preview;
const LIVE = process.env.PARITY_BASE_URL || 'http://127.0.0.1:4292';
if (!process.env.PARITY_BASE_URL) {
  // Windows needs the .cmd shim: `spawn('npx', …)` fails with ENOENT there.
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  preview = spawn(npx, ['vite', 'preview', '--port', '4292', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', shell: process.platform === 'win32' });
  for (let i = 0; i < 60; i++) { try { await fetch(LIVE); break; } catch { await new Promise(r => setTimeout(r, 500)); } }
}

const FREEZE = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}';
const browser = await chromium.launch();
const results = [];

async function shot(url, width, cfg = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  if (cfg.setup) await cfg.setup(page, { width });
  await page.goto(url, { waitUntil: 'networkidle' });
  if (cfg.after) await cfg.after(page, { width });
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
    for (let i = 0; i < da.length; i += 4) {
      const masked = (da[i] === 255 && da[i + 1] === 0 && da[i + 2] === 255) || (db[i] === 255 && db[i + 1] === 0 && db[i + 2] === 255);
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      const off = !masked && d > 48;
      if (off) bad++;
      const g = (da[i] + da[i + 1] + da[i + 2]) / 3;
      od.data[i] = off ? 255 : g * 0.3 + 178; od.data[i + 1] = off ? 0 : g * 0.3 + 178; od.data[i + 2] = off ? 60 : g * 0.3 + 178; od.data[i + 3] = 255;
    }
    ox.putImageData(od, 0, 0);
    const blob = await out.convertToBlob({ type: 'image/png' });
    const png = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    return { ratio: bad / (w * h), heightA: ia.height, heightB: ib.height, png };
  }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')]);
  await page.close();
  return r;
}

for (const s of states) {
  const c = config[s.id];
  if (!c) { results.push({ id: s.id, status: 'NOT MAPPED', note: 'add this state to parity.config.mjs' }); continue; }
  if (c.skip) { results.push({ id: s.id, status: 'SKIPPED', note: c.skip }); continue; }
  for (const width of [1440, 390]) {
    const ref = await shot(`http://127.0.0.1:4291/${s.id}.html`, width, { mask: c.refMask || c.mask });
    const live = await shot(LIVE + c.route, width, c);
    const d = await diff(ref, live);
    const tag = `${s.id}@${width}`;
    fs.writeFileSync(path.join(OUT, tag + '.ref.png'), ref);
    fs.writeFileSync(path.join(OUT, tag + '.live.png'), live);
    fs.writeFileSync(path.join(OUT, tag + '.diff.png'), Buffer.from(d.png.split(',')[1], 'base64'));
    const status = d.ratio <= MAX && Math.abs(d.heightA - d.heightB) <= 8 ? 'PASS' : 'FAIL';
    // A failed state keeps the reason the config recorded for it, so the report
    // explains WHAT is different instead of only that something is.
    results.push({ id: tag, status, diff: (d.ratio * 100).toFixed(2) + '%', height: `${d.heightA} ref / ${d.heightB} live`, note: status === 'FAIL' ? c.note : undefined });
  }
}

await browser.close();
refServer.close();
preview?.kill();

const rows = results.map(r => `<tr class="${r.status}"><td>${r.id}</td><td>${r.status}</td><td>${r.diff || ''}</td><td>${r.height || r.note || ''}${r.note && r.height ? `<br><span class="note">${r.note}</span>` : ''}</td><td>${r.diff ? `<a href="${r.id}.ref.png">mockup</a> · <a href="${r.id}.live.png">live</a> · <a href="${r.id}.diff.png">diff</a>` : ''}</td></tr>`).join('');
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset=utf-8><title>Design parity</title><style>body{font:14px system-ui;margin:24px}td,th{padding:6px 10px;border-bottom:1px solid #ddd}.FAIL td:nth-child(2){color:#B42318;font-weight:700}.PASS td:nth-child(2){color:#16834A;font-weight:700}.note{color:#56655C;font-size:12.5px}</style><h1>Design parity (max ${(MAX * 100).toFixed(1)}% pixels)</h1><table><tr><th>State</th><th>Result</th><th>Pixels off</th><th>Height / why</th><th>Images</th></tr>${rows}</table>`);
console.table(results);
const failed = results.filter(r => r.status === 'FAIL' || r.status === 'NOT MAPPED');
console.log(`\nReport: artifacts/design-parity/index.html. ${failed.length} state(s) failing or unmapped.`);
process.exit(failed.length ? 1 : 0);
