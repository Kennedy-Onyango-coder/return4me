// Section metrics: prints the top and height of every Home section in the
// reference artboard next to the same section in the live app, so layout drift
// can be fixed top-down with numbers instead of eyeballing diff images.
//
// Usage (from the repo root, after `npm run build`):
//   node design/return4me-design-handoff/tools/section-metrics.mjs
//   node design/return4me-design-handoff/tools/section-metrics.mjs --width 1440
//   node design/return4me-design-handoff/tools/section-metrics.mjs --state Main--default --route /
//
// It reuses the same plumbing as design-parity.mjs (static server for the
// reference HTML, `vite preview` for the live build, animations frozen), loads
// parity.config.mjs for the API mocks, and prints one row per section:
//
//   key            ref top  ref h | live top  live h |  Δtop   Δh
//
// A non-zero Δtop means everything below that section is shifted by the same
// amount on the live page, which is exactly what the pixel gate punishes.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACK = path.resolve(HERE, '..');
const ROOT = process.cwd();
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const STATE = arg('state', 'Main--default');
const ROUTE = arg('route', null);
const WIDTHS = (arg('width', null) ? [Number(arg('width'))] : [1440, 390]);

const config = (await import(pathToFileURL(path.join(HERE, 'parity.config.mjs')).href)).default;
const cfg = config[STATE] || {};

// The sections, in the order the artboard draws them. Each key is matched on
// BOTH pages, and the Nth match on the reference is compared with the Nth match
// on the live page.
const KEYS = [
  'header.nav',
  '.navin',
  '.navin .links',
  'section.wrap',
  'section[aria-label]',
  '.mq',
  'h1',
  'h2',
  '.search',
  '.eyebrow',
  '.bob',
  '.zoom h3',
  '.zoom p',
  '.step',
  '.step h3',
  '.step p',
  '.step ul',
  '.icard',
  '.icard h3',
  '.icard .media',
  '.icard .ibody',
  '.icard .facts',
  '.icard .facts li',
  '.icard .ifoot',
  '.zoom',
  'footer.foot',
  '.foot .wrap',
  '.foot-legal',
];


// 1. Static server for the reference page (/assets is served from public/).
const types = { '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.js': 'text/javascript' };
const refServer = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = p.startsWith('/assets/') ? path.join(ROOT, 'public', p) : path.join(PACK, 'reference', 'html', p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(4293);

// 2. The live app (vite preview of the production build).
const LIVE = process.env.PARITY_BASE_URL || 'http://127.0.0.1:4294';
let preview;
if (!process.env.PARITY_BASE_URL) {
  // Windows needs the .cmd shim: `spawn('npx', …)` fails with ENOENT there.
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  preview = spawn(npx, ['vite', 'preview', '--port', '4294', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', shell: process.platform === 'win32' });
  for (let i = 0; i < 60; i++) { try { await fetch(LIVE); break; } catch { await new Promise(r => setTimeout(r, 500)); } }

const FREEZE = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}';
const browser = await chromium.launch();

async function measure(url, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  if (cfg.setup) await cfg.setup(page, { width });
  await page.goto(url, { waitUntil: 'networkidle' });
  if (cfg.after) await cfg.after(page, { width });
  await page.addStyleTag({ content: FREEZE });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const out = await page.evaluate((keys) => {
    const rows = {};
    for (const key of keys) {
      rows[key] = [...document.querySelectorAll(key)].map((el) => {
        const r = el.getBoundingClientRect();
        const label = el.querySelector('h3,h2,p,span')?.textContent || el.textContent || '';
        return { top: Math.round(r.top + window.scrollY), height: Math.round(r.height), label: label.trim().slice(0, 26) };
      });
    }
    return { rows, total: Math.round(document.documentElement.scrollHeight) };
  }, KEYS);
  await ctx.close();
  return out;
}

const pad = (v, w) => String(v).padStart(w);
for (const width of WIDTHS) {
  const ref = await measure(`http://127.0.0.1:4293/${STATE}.html`, width);
  const live = await measure(LIVE + (ROUTE || cfg.route || '/'), width);
  console.log(`\n=== ${STATE} @ ${width}px ===`);
  console.log('key                    i   ref top  ref h | live top  live h |   dTop   dH');
  for (const key of KEYS) {
    const a = ref.rows[key] || [];
    const b = live.rows[key] || [];
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const ra = a[i];
      const rb = b[i];
      const label = `${key}${n > 1 ? `[${i}]` : ''}`;
      if (!ra || !rb) {
        const r = ra ? `${pad(ra.top, 8)} ${pad(ra.height, 6)}` : '       -      -';
        const l = rb ? `${pad(rb.top, 8)} ${pad(rb.height, 6)}` : '       -      -';
        console.log(`${label.padEnd(22)}${pad(i, 3)}  ${r} | ${l} |  ${ra ? '(missing on live)' : '(only on live)'}`);
        continue;
      }
      const dTop = rb.top - ra.top;
      const dH = rb.height - ra.height;
      const flag = dTop || dH ? '' : '  ok';
      const note = ra.label === rb.label ? '' : `   ref:"${ra.label}" live:"${rb.label}"`;
      console.log(`${label.padEnd(22)}${pad(i, 3)}  ${pad(ra.top, 8)} ${pad(ra.height, 6)} | ${pad(rb.top, 8)} ${pad(rb.height, 6)} | ${pad(dTop > 0 ? `+${dTop}` : dTop, 6)} ${pad(dH > 0 ? `+${dH}` : dH, 4)}${flag}${note}`);
    }
  }
  console.log(`page height: ref ${ref.total} | live ${live.total} | d ${live.total - ref.total}`);
}

await browser.close();
refServer.close();
preview?.kill();

}
