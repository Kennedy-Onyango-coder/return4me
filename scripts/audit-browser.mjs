// Local, synthetic-data browser audit. No application server or live providers are used.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const root = process.cwd();
const EDGE = process.env.R4M_BROWSER_EXECUTABLE || String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`;
const HTTP_PORT = Number(process.env.R4M_BROWSER_HTTP_PORT || 4179);
const stage = message => console.log(`[audit] ${message}`);
setTimeout(() => {
  console.error('[audit] timed out');
  process.exit(124);
}, 120000).unref();
const source = fs.readFileSync(path.join(root, 'src/db/database.ts'), 'utf8');
const seed = source.slice(source.indexOf('const list = ['), source.indexOf('// Derives Recovery Fee Engine inputs'));
const categories = [...seed.matchAll(/id: "([^"]+)",[\s\S]*?name_en: "([^"]+)",[\s\S]*?name_sw: "([^"]+)",[\s\S]*?total_fee: (\d+),[\s\S]*?is_sensitive_document: (true|false)/g)]
  .map((m) => ({ id: m[1], name_en: m[2], name_sw: m[3], total_fee: +m[4], is_sensitive_document: m[5] === 'true' }));
let customerSessionEnabled = false;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__audit/customer-session') {
    customerSessionEnabled = url.searchParams.get('enabled') === 'true';
    res.writeHead(204).end();
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/api/customer/me' && !customerSessionEnabled) {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const responses = {
      '/api/categories': categories,
      '/api/stats': { activeAgentsCount: 0 }, '/api/items/search': [],
      '/api/dev/test-mode': { testModeEnabled: false },
      // PHASE 16 — Track My Claim is now a customer-authenticated action, so
      // the page only opens the lookup modal when a live customer session
      // exists. This synthetic server therefore has to present one, in the same
      // shape the real GET /api/customer/me returns. WITHOUT this the Track My
      // Claim click legitimately redirects to /account and the modal assertions
      // below would fail for the right reason but measure nothing.
      '/api/customer/me': {
        customer: {
          id: 'AUDIT-CUSTOMER', full_name: 'Audit Customer', phone: '+254712345678',
          status: 'active', created_at: null, updated_at: null,
        },
      },
    };
    if (url.pathname === '/api/claims/lookup') {
      let body = ''; req.on('data', chunk => body += chunk);
      req.on('end', () => setTimeout(() => {
        const ok = JSON.parse(body).claimId === 'AUDIT-OK';
        res.statusCode = ok ? 200 : 404;
        res.end(JSON.stringify(ok ? { claim: { id: 'AUDIT-OK', status: 'pending_verification' }, item: { category_id: 'national-id' }, agent: null } : { error: 'Synthetic claim not found' }));
      }, 500));
      return;
    }
    res.end(JSON.stringify(responses[url.pathname] ?? {})); return;
  }
  let file = path.join(root, 'dist', url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(path.join(root, 'dist'))) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file)) file = path.join(root, 'dist/index.html');
  res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
stage('starting synthetic server');
await new Promise(resolve => server.listen(HTTP_PORT, '127.0.0.1', resolve));
stage('synthetic server listening');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'return4me-audit-'));
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
  ...(process.env.CI === 'true' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });
edge.on('error', error => console.error(`[audit] Edge launch failed: ${error.message}`));
stage('Edge launched');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  // Chromium chooses an available debugging port and publishes it atomically
  // in this isolated profile. This avoids fixed-port collisions on shared CI
  // runners and works with both Edge (local Windows) and Chrome (Linux CI).
  const activePortFile = path.join(profile, 'DevToolsActivePort');
  let debugPort = null;
  for (let i = 0; i < 100; i++) {
    if (edge.exitCode !== null) throw new Error(`Browser exited before DevTools was ready (code ${edge.exitCode})`);
    try {
      const activePort = fs.readFileSync(activePortFile, 'utf8').trim().split(/\r?\n/)[0];
      if (/^\d+$/.test(activePort)) { debugPort = Number(activePort); break; }
    } catch { /* Chromium has not published its debugging port yet. */ }
    await sleep(300);
  }
  if (!debugPort) throw new Error('Chromium DevToolsActivePort was not created');
  let pages;
  for (let i = 0; i < 30; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (response.ok) { pages = await response.json(); break; }
    } catch { /* DevTools HTTP endpoint is still starting. */ }
    await sleep(300);
  }
  if (!pages?.some(page => page.type === 'page')) throw new Error('Chromium DevTools page endpoint unavailable');
  stage('DevTools endpoint available');
  ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  stage('DevTools websocket connected');
  let id = 0; const pending = new Map(); const errors = [];
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) { const p = pending.get(message.id); pending.delete(message.id); message.error ? p.reject(message.error) : p.resolve(message.result); }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const next = ++id;
    const timeout = setTimeout(() => { pending.delete(next); reject(new Error(`${method} timed out`)); }, 10000);
    pending.set(next, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
    ws.send(JSON.stringify({ id: next, method, params }));
  });
  const evaluate = async expression => {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const screenshotDir = process.env.R4M_SCREENSHOT_DIR
    ? path.resolve(process.env.R4M_SCREENSHOT_DIR)
    : path.join(os.tmpdir(), 'return4me-r0-screenshots');
  fs.mkdirSync(screenshotDir, { recursive: true });
  const captureFullPage = async name => {
    const metrics = await call('Page.getLayoutMetrics');
    const size = metrics.cssContentSize || metrics.contentSize;
    if (!size?.width || !size?.height) throw new Error(`Could not measure full-page screenshot: ${JSON.stringify(metrics)}`);
    const shot = await call('Page.captureScreenshot', {
      format: 'png', fromSurface: true, captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 },
    });
    const file = path.join(screenshotDir, `${name}.png`);
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    stage(`captured ${name} (${size.width}x${size.height})`);
    return path.basename(file);
  };
  await call('Runtime.enable'); await call('Page.enable');
  stage('Runtime and Page domains enabled');
  await call('Network.enable');
  stage('Network domain enabled');
  await call('Network.setBlockedURLs', { urls: ['https://*', 'http://*.com/*'] });
  stage('External network blocked');
  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/` }); await sleep(1800);
  stage('Application page loaded');
  stage('Checking application mount');
  if (!await evaluate(`typeof window.setView === 'function'`)) {
    console.log(JSON.stringify({ errors, body: await evaluate('document.body.innerText'), html: await evaluate('document.head.innerHTML') }, null, 2));
    throw new Error('Application failed to mount');
  }
  const screenshots = [];
  const results = { synthetic: true, categories: categories.length, errors, surfaces: [], modal: [], navigation: [], screenshots };
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  screenshots.push(await captureFullPage('home-1440'));
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(300);
  screenshots.push(await captureFullPage('home-390'));

  // N-05: exercise the real compact disclosure and browser history in a real
  // browser. The only backend is the synthetic in-process fixture above.
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  // React commits the disclosure state after the click event returns. Wait for
  // the rendered state rather than reading the pre-commit DOM in the same task.
  const mobileTriggerClicked = await evaluate(`(()=>{const b=document.querySelector('button[aria-label="Open menu"]');if(!b)return false;b.click();return true})()`);
  if (!mobileTriggerClicked) throw new Error('Mobile navigation trigger was not found');
  await sleep(180);
  const mobileOpen = await evaluate(`(()=>{const b=document.querySelector('button[aria-label="Open menu"]');return{found:!!b,expanded:b?.getAttribute('aria-expanded'),panel:!!document.querySelector('[role="navigation"][aria-label="Site menu"]')}})()`);
  if (!mobileOpen.found || mobileOpen.expanded !== 'true' || !mobileOpen.panel) throw new Error(`Mobile navigation disclosure failed: ${JSON.stringify(mobileOpen)}`);
  await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(180);
  const escapeClose = await evaluate(`(()=>{const b=document.querySelector('button[aria-label="Open menu"]');return{expanded:b?.getAttribute('aria-expanded'),focusRestored:document.activeElement===b}})()`);
  if (escapeClose.expanded !== 'false' || !escapeClose.focusRestored) throw new Error(`Mobile menu Escape/focus restoration failed: ${JSON.stringify(escapeClose)}`);
  await evaluate(`document.querySelector('button[aria-label="Open menu"]').click()`);
  const destinationFound = await evaluate(`(()=>{const panel=document.getElementById('public-nav-menu');const b=[...panel.querySelectorAll('button')].find(x=>x.innerText.trim()==='Browse found items');if(!b)return false;b.click();return true})()`);
  if (!destinationFound) throw new Error('Mobile drawer Browse found items destination was not found');
  await sleep(700);
  const mobileDestination = await evaluate(`({path:location.pathname,focus:document.activeElement.id})`);
  if (mobileDestination.path !== '/lost' || mobileDestination.focus !== 'main-content') throw new Error(`Mobile destination/focus transition failed: ${JSON.stringify(mobileDestination)}`);
  screenshots.push(await captureFullPage('browse-390'));
  await evaluate('history.back()'); await sleep(700);
  const mobileBack = await evaluate('location.pathname');
  if (mobileBack !== '/') throw new Error(`Mobile browser Back did not restore home: ${mobileBack}`);
  await evaluate(`document.querySelector('button[aria-label="Open menu"]').click()`);
  await sleep(180);
  const mobileReportLostFound = await evaluate(`(()=>{const panel=document.getElementById('public-nav-menu');const b=[...panel.querySelectorAll('button')].find(x=>x.innerText.trim()==='I Lost Something');if(!b)return false;b.click();return true})()`);
  if (!mobileReportLostFound) throw new Error('Mobile drawer I Lost Something destination was not found');
  await sleep(700);
  const mobileReportLost = await evaluate(`({path:location.pathname,focus:document.activeElement.id})`);
  if (mobileReportLost.path !== '/report-lost' || mobileReportLost.focus !== 'main-content') throw new Error(`Mobile I Lost Something destination/focus transition failed: ${JSON.stringify(mobileReportLost)}`);
  screenshots.push(await captureFullPage('report-lost-390'));
  await evaluate('history.back()'); await sleep(700);
  const mobileReportLostBack = await evaluate('location.pathname');
  if (mobileReportLostBack !== '/') throw new Error(`Mobile browser Back after I Lost Something failed: ${mobileReportLostBack}`);

  // Capture Browse in the anonymous public state to match the public artboards.
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const anonDesktopBrowseFound = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=nav&&[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='Browse found items');if(!b)return false;b.click();return true})()`);
  if (!anonDesktopBrowseFound) throw new Error('Anonymous desktop Browse destination was not found');
  await sleep(700);
  const anonDesktopDestination = await evaluate(`({path:location.pathname,current:document.querySelector('nav[aria-label="Main navigation"] button[aria-current="page"]')?.innerText.trim()})`);
  if (anonDesktopDestination.path !== '/lost' || anonDesktopDestination.current !== 'Browse found items') throw new Error(`Anonymous desktop Browse state failed: ${JSON.stringify(anonDesktopDestination)}`);
  screenshots.push(await captureFullPage('browse-1440'));
  await evaluate('history.back()'); await sleep(700);
  const anonDesktopBack = await evaluate('location.pathname');
  if (anonDesktopBack !== '/') throw new Error(`Anonymous desktop browser Back failed: ${anonDesktopBack}`);
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const sessionEnabled = await fetch(`http://127.0.0.1:${HTTP_PORT}/__audit/customer-session?enabled=true`);
  if (!sessionEnabled.ok) throw new Error('Could not enable the synthetic customer session for authenticated route audits');
  await evaluate('location.reload()'); await sleep(1800);

  results.navigation.push({ mobileOpen, escapeClose, mobileDestination, mobileBack, mobileReportLostFound, mobileReportLost, mobileReportLostBack, anonDesktopBrowseFound, anonDesktopDestination, anonDesktopBack });

  // Desktop navigation must expose the named landmark, mark the active page,
  // and participate in native browser history as well.
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const desktopNav = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=nav&&[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='Browse found items');if(!b)return{landmark:!!nav,found:false};b.click();return{landmark:!!nav,found:true}})()`);
  if (!desktopNav.landmark || !desktopNav.found) throw new Error(`Desktop navigation landmark/Browse found items destination missing: ${JSON.stringify(desktopNav)}`);
  await sleep(700);
  const desktopDestination = await evaluate(`(()=>({path:location.pathname,current:document.querySelector('nav[aria-label="Main navigation"] button[aria-current="page"]')?.innerText.trim()}))()`);
  if (desktopDestination.path !== '/lost' || desktopDestination.current !== 'Browse found items') throw new Error(`Desktop active Browse found items destination failed: ${JSON.stringify(desktopDestination)}`);
  await evaluate('history.back()'); await sleep(700);
  const desktopBack = await evaluate('location.pathname');
  if (desktopBack !== '/') throw new Error(`Desktop browser Back did not restore home: ${desktopBack}`);
  const desktopReportLostFound = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=nav&&[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='I Lost Something');if(!b)return false;b.click();return true})()`);
  if (!desktopReportLostFound) throw new Error('Desktop I Lost Something destination was not found');
  await sleep(700);
  const desktopReportLost = await evaluate(`(()=>({path:location.pathname,current:document.querySelector('nav[aria-label="Main navigation"] button[aria-current="page"]')?.innerText.trim()}))()`);
  if (desktopReportLost.path !== '/report-lost' || desktopReportLost.current !== 'I Lost Something') throw new Error(`Desktop I Lost Something active destination failed: ${JSON.stringify(desktopReportLost)}`);
  screenshots.push(await captureFullPage('report-lost-1440'));
  await evaluate('history.back()'); await sleep(700);
  const desktopReportLostBack = await evaluate('location.pathname');
  if (desktopReportLostBack !== '/') throw new Error(`Desktop browser Back after I Lost Something failed: ${desktopReportLostBack}`);
  results.navigation.push({ desktopNav, desktopDestination, desktopBack, desktopReportLostFound, desktopReportLost, desktopReportLostBack });
  for (const width of [320, 360, 375, 390, 414, 768, 1024, 1280, 1366, 1440, 1920]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    for (const view of ['home', 'owner', 'finder', 'agent', 'admin']) {
      await evaluate(`window.setView(${JSON.stringify(view)})`); await sleep(500);
      results.surfaces.push(await evaluate(`({width:innerWidth,view:${JSON.stringify(view)},scrollWidth:document.documentElement.scrollWidth,headings:[...document.querySelectorAll('h1,h2')].map(e=>e.textContent),buttons:[...document.querySelectorAll('button')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<24).length})`));
    }
  }
  for (const width of [390, 1366]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    await evaluate(`window.setView('owner')`); await sleep(600);
    for (let cycle = 0; cycle < 3; cycle++) {
      const clicked = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.includes('Track My')); if(!b) return false; b.click(); return true})()`);
      if (!clicked) throw new Error('Track My Claim button not found');
      await sleep(250);
      const snapshot = await evaluate(`(()=>{const d=document.querySelector('[role=dialog]');const overlay=d.parentElement;const r=d.getBoundingClientRect();const o=overlay.getBoundingClientRect();const ancestors=[];for(let e=overlay;e;e=e.parentElement){const s=getComputedStyle(e);if(s.transform!=='none'||s.filter!=='none'||s.perspective!=='none')ancestors.push({tag:e.tagName,class:e.className,transform:s.transform,filter:s.filter,perspective:s.perspective})}return {width:${width},cycle:${cycle},top:r.top,bottom:r.bottom,height:r.height,overlayTop:o.top,overlayBottom:o.bottom,overlayHeight:o.height,viewport:innerHeight,focus:document.activeElement.id,overflow:document.body.style.overflow,ancestors};})()`);
      await evaluate(`(()=>{const d=document.querySelector('[role=dialog]');const b=d.querySelectorAll('button');b[b.length-1].focus()})()`);
      await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      snapshot.tabWrap = await evaluate(`document.activeElement.getAttribute('aria-label')`);
      if (cycle === 0) {
        await evaluate(`(()=>{const set=(id,value)=>{const el=document.getElementById(id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))};set('track-claim-id','AUDIT-MISSING');set('track-phone','0712345678');[...document.querySelectorAll('[role=dialog] button')].find(e=>e.textContent.includes('Look Up')).click()})()`);
        await sleep(800);
        snapshot.failedLookup = await evaluate(`document.querySelector('[role=dialog] .bg-red-50')?.textContent.trim() || null`);
        await evaluate(`(()=>{const set=(id,value)=>{const el=document.getElementById(id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))};set('track-claim-id','AUDIT-OK');set('track-phone','0712345678');[...document.querySelectorAll('[role=dialog] button')].find(e=>e.textContent.includes('Look Up')).click()})()`);
        await sleep(800);
        // PHASE 11B: this check went stale TWICE over. It first queried the wrapper class
        // `[role=dialog] .bg-stone-50`, which stopped matching when the claim-status panel
        // migrated to the semantic `bg-canvas-muted` token; then, even reading the dialog's
        // text, a case-sensitive `.includes('Pending Verification')` could never match because
        // the status badge carries CSS `uppercase`, so innerText is `PENDING VERIFICATION`.
        // Reproduced in a real browser: the panel DOES render (status text + item block).
        // Assert case-insensitively on the dialog's text, so neither a palette/token change nor
        // a CSS text-transform can turn a working lookup into a recorded failure again.
        snapshot.successfulLookup = await evaluate(`/pending verification/i.test(document.querySelector('[role=dialog]')?.innerText || '')`);
      }
      await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(100);
      snapshot.closed = await evaluate(`!document.querySelector('[role=dialog]')`);
      snapshot.restored = await evaluate(`document.activeElement.textContent.includes('Track My')`);
      results.modal.push(snapshot);
    }
  }
  if (errors.length) throw new Error(`Browser runtime exceptions: ${errors.join(' | ')}`);
  const outputPath = process.env.R4M_BROWSER_AUDIT_OUTPUT
    ? path.resolve(process.env.R4M_BROWSER_AUDIT_OUTPUT)
    : path.join(root, 'docs/browser-audit-results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  stage(`wrote ${outputPath}`);
  console.log(JSON.stringify(results, null, 2));
} finally {
  ws?.close(); edge.kill(); server.close();
}