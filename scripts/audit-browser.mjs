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
let syntheticAgentQueueMode = 'success';
let syntheticFinderTrackingMode = 'error';
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__audit/agent-queue-mode') {
    syntheticAgentQueueMode = url.searchParams.get('mode') === 'error' ? 'error' : 'success';
    res.writeHead(204).end();
    return;
  }
  if (url.pathname === '/__audit/finder-tracking-mode') {
    syntheticFinderTrackingMode = url.searchParams.get('mode') === 'error' ? 'error' : 'success';
    res.writeHead(204).end();
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/api/finder/tracking') {
      if (syntheticFinderTrackingMode === 'error') {
        res.statusCode = 503;
        res.end(JSON.stringify({ error: 'Synthetic temporary tracking failure' }));
        return;
      }
      res.end(JSON.stringify({ tracking: {
        item_reference: 'AUDIT-FOUND-01', item_name: 'Synthetic found item',
        status_label: 'Report received', expires_at: '2030-01-01T00:00:00.000Z',
        milestones: [{ key: 'received', label: 'Report received', completed: true, occurred_at: '2026-12-07T09:00:00.000Z' }],
      } }));
      return;
    }
    if (url.pathname === '/api/agents/queue' && syntheticAgentQueueMode === 'error') {
      res.statusCode = 503;
      res.end(JSON.stringify({ error: 'Synthetic Agent queue unavailable' }));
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
      // PHASE 4.2 — synthetic authenticated Agent Hub read model. This token is
      // local to the isolated browser profile and is never sent to a real API.
      '/api/agents/queue': {
        agent: {
          business_name: 'Synthetic Audit Agent',
          location_address: 'Central Business District, Nairobi',
          payout_method_type: 'Personal M-Pesa',
          mpesa_till_or_paybill: '2547******78',
          shop_photo_url: null,
          has_shop_photo: true,
          has_id_document: true,
        },
        earnings: {
          totalEarned: 0, completedPayoutsCount: 0,
          pendingSettlementEarnings: 0, pendingSettlementsCount: 0,
          disputedSettlementEarnings: 0, disputedSettlementsCount: 0,
          reviewRequiredEarnings: 0, reviewRequiredCount: 0,
        },
        pendingDropoffs: [],
        holdingItems: [],
      },
      '/api/agents/payout-settings': {
        payout: {
          method: 'Personal M-Pesa', masked_destination: '••••••••5678',
          eligible: true, risk_class: 'low', format_check_only: true,
          phone_ownership_verified: false, phone_ownership_verified_at: null,
          admin_call_attested: false, admin_call_attested_at: null,
        },
        verification: {
          verification_available: false, channel: 'none', configured_channel: 'none',
          reason: 'no_delivery_channel_configured',
          message: 'Synthetic audit: no verification code was sent.',
        },
        pending_request: null,
        latest_request: null,
      },
      '/api/admin/dashboard': {
        stats: {
          pendingAgentsCount: 0, itemsAtAgentCount: 0,
          escrowHeldAmount: 0, escrowHeldCount: 0, totalRevenue: 0,
        },
        agents: [], disputes: [], items: [], ledger: [], pendingSettlements: [],
        auditLogs: [], currentAdminTotpEnabled: false, socialPublishingPaused: false,
      },
      '/api/admin/settings/pause-status': {
        statuses: { reports: false, claims: false, payments: false, payouts: false, handovers: false },
      },
      '/api/admin/categories': categories,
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
const debugPort = Number(process.env.R4M_BROWSER_DEBUG_PORT || 9222);
let browserStderr = '';
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${debugPort}`,
  ...(process.env.CI === 'true' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
edge.stderr.setEncoding('utf8');
edge.stderr.on('data', chunk => { browserStderr = (browserStderr + chunk).slice(-8000); });
edge.on('error', error => console.error(`[audit] Browser launch failed: ${error.message}`));
stage(`Chromium launched (debug port ${debugPort})`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  // Use a loopback-only debugging port and verify the HTTP endpoint directly.
  // This avoids relying on DevToolsActivePort file publication, which can fail
  // on hosted Linux Chrome even when the browser process remains alive. The
  // port can be overridden for runners with a local collision.
  let pages;
  for (let i = 0; i < 100; i++) {
    if (edge.exitCode !== null) throw new Error(`Browser exited before DevTools was ready (code ${edge.exitCode}). ${browserStderr}`);
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (response.ok) { pages = await response.json(); break; }
    } catch { /* DevTools HTTP endpoint is still starting. */ }
    await sleep(300);
  }
  if (!pages) throw new Error(`Chromium DevTools HTTP endpoint was not ready on port ${debugPort}. ${browserStderr}`);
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
  // Poll observable browser state rather than relying on fixed delays.
  const waitFor = async (condition, timeoutMs = 4000) => {
    const deadline = Date.now() + timeoutMs;
    let lastValue;
    while (Date.now() < deadline) {
      lastValue = await condition();
      if (lastValue) return lastValue;
      await sleep(50);
    }
    throw new Error('Timed out waiting for browser state after ' + timeoutMs + 'ms; last value: ' + JSON.stringify(lastValue));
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
  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/` }); await waitFor(async () => evaluate(`typeof window.setView === 'function'`));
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

  // N-05 / GROUP A: exercise the artboard header on a real phone. The Main
  // artboard has ONE navigation strip and no disclosure, so this block asserts
  // the artboard's own mobile behaviour: below 760px the strip becomes the
  // app's navigation, every destination is reachable in it, and the drawer and
  // bottom tab bar it replaced are gone rather than merely unused.
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(300);
  const mobileNav = await evaluate(`(()=>{
    const nav=document.querySelector('nav[aria-label="Main navigation"]');
    const items=nav?[...nav.querySelectorAll('button')].map(b=>b.innerText.trim()):[];
    const links=nav?getComputedStyle(nav):null;
    return {
      landmark:!!nav,
      items,
      drawerTrigger:!!document.querySelector('button[aria-label="Open menu"]'),
      drawerPanel:!!document.getElementById('public-nav-menu'),
      tabBar:!!document.querySelector('nav[aria-label="Mobile navigation"]'),
      scrolls:links?links.flexWrap==='nowrap'&&links.overflowX==='auto':false,
      fullRow:links?links.order==='3':false,
    };
  })()`);
  if (!mobileNav.landmark) throw new Error(`Mobile navigation landmark missing: ${JSON.stringify(mobileNav)}`);
  for (const label of ['Home', 'Browse found items', 'I Lost Something', 'I Found Something', 'Become an Agent']) {
    if (!mobileNav.items.includes(label)) throw new Error(`Mobile navigation is missing "${label}": ${JSON.stringify(mobileNav)}`);
  }
  if (mobileNav.drawerTrigger || mobileNav.drawerPanel) throw new Error(`The artboard header has no drawer, but one is rendered: ${JSON.stringify(mobileNav)}`);
  if (mobileNav.tabBar) throw new Error(`The artboard header has no bottom tab bar, but one is rendered: ${JSON.stringify(mobileNav)}`);
  if (!mobileNav.scrolls || !mobileNav.fullRow) throw new Error(`Mobile strip is not the artboard's own: ${JSON.stringify(mobileNav)}`);
  // The strip's second destination is the mobile route to the browse surface.
  const mobileBrowseClicked = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='Browse found items');if(!b)return false;b.click();return true})()`);
  if (!mobileBrowseClicked) throw new Error('Mobile Browse found items destination was not found');
  await sleep(700);
  const mobileDestination = await evaluate(`({path:location.pathname,focus:document.activeElement.id})`);
  if (mobileDestination.path !== '/lost' || mobileDestination.focus !== 'main-content') throw new Error(`Mobile Browse destination/focus transition failed: ${JSON.stringify(mobileDestination)}`);
  screenshots.push(await captureFullPage('browse-390'));
  await evaluate('history.back()'); await sleep(700);
  const mobileBack = await evaluate('location.pathname');
  if (mobileBack !== '/') throw new Error(`Mobile browser Back did not restore home: ${mobileBack}`);
  const mobileReportLostFound = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='I Lost Something');if(!b)return false;b.click();return true})()`);
  if (!mobileReportLostFound) throw new Error('Mobile I Lost Something destination was not found');
  await sleep(700);
  const mobileReportLost = await evaluate(`({path:location.pathname,focus:document.activeElement.id})`);
  if (mobileReportLost.path !== '/report-lost' || mobileReportLost.focus !== 'main-content') throw new Error(`Mobile I Lost Something destination/focus transition failed: ${JSON.stringify(mobileReportLost)}`);
  screenshots.push(await captureFullPage('report-lost-390'));
  await evaluate('history.back()'); await sleep(700);
  const mobileReportLostBack = await evaluate('location.pathname');
  if (mobileReportLostBack !== '/') throw new Error(`Mobile browser Back after I Lost Something failed: ${mobileReportLostBack}`);
  results.navigation.push({ mobileNav, mobileDestination, mobileBack, mobileReportLostFound, mobileReportLost, mobileReportLostBack });

  // Desktop: the same one strip, with `aria-current` marking the active page,
  // the artboard's five destinations in order, and the hero search still
  // scrolling the visitor to the found-items section.
  await evaluate(`window.setView('home')`);
  await sleep(500);
  await evaluate('window.scrollTo(0,0)');
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  // The artboard's five labels fit one row with the packaged webfonts and wrap
  // with the fallback stack, so the one-row assertion waits for the fonts. This
  // is a measurement precondition, not a relaxation: every assertion in this
  // block is made after the same wait.
  await evaluate('document.fonts.ready.then(() => true)');
  await sleep(300);
  const desktopNav = await evaluate(`(()=>{
    const nav=document.querySelector('nav[aria-label="Main navigation"]');
    const buttons=nav?[...nav.querySelectorAll('button')]:[];
    const items=buttons.map(b=>b.innerText.trim());
    const visible=buttons.every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0});
    const form=document.querySelector('form[role="search"]');
    const submit=form?form.querySelector('button[type="submit"]'):null;
    if(submit)submit.click();
    return {
      landmark:!!nav,
      items,
      visible,
      current:nav?[...nav.querySelectorAll('[aria-current="page"]')].map(b=>b.innerText.trim()):[],
      heroSearch:!!submit,
    };
  })()`);
  const expectedOrder = ['Home', 'Browse found items', 'I Lost Something', 'I Found Something', 'Become an Agent'];
  if (!desktopNav.landmark || !desktopNav.heroSearch) throw new Error(`Desktop navigation/Home search missing: ${JSON.stringify(desktopNav)}`);
  if (JSON.stringify(desktopNav.items) !== JSON.stringify(expectedOrder)) throw new Error(`Desktop navigation is not the artboard's five destinations in order: ${JSON.stringify(desktopNav)}`);
  if (!desktopNav.visible) throw new Error(`A desktop destination rendered no box: ${JSON.stringify(desktopNav)}`);
  if (desktopNav.current.join() !== 'Home') throw new Error(`Desktop navigation does not mark Home as the current page: ${JSON.stringify(desktopNav)}`);
  await sleep(500);
  const desktopDestination = await evaluate(`(()=>{const target=document.getElementById('found-items');return{path:location.pathname,targetFound:!!target,targetVisible:!!target&&target.getBoundingClientRect().top<innerHeight,scrollY:scrollY}})()`);
  if (desktopDestination.path !== '/' || !desktopDestination.targetFound || !desktopDestination.targetVisible || desktopDestination.scrollY < 1) throw new Error(`Home hero search did not scroll to the found-items section: ${JSON.stringify(desktopDestination)}`);
  screenshots.push(await captureFullPage('browse-1440'));
  await evaluate('window.scrollTo(0,0)'); await sleep(150);
  const desktopBack = await evaluate('location.pathname');
  if (desktopBack !== '/') throw new Error(`Desktop Home hero search changed route unexpectedly: ${desktopBack}`);
  const desktopReportLostFound = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const b=nav&&[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='I Lost Something');if(!b)return false;b.click();return true})()`);
  if (!desktopReportLostFound) throw new Error('Desktop I Lost Something destination was not found');
  await sleep(700);
  const desktopReportLost = await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Main navigation"]');const lost=[...nav.querySelectorAll('button')].find(x=>x.innerText.trim()==='I Lost Something');return{path:location.pathname,current:lost?.getAttribute('aria-current')==='page'?lost.innerText.trim():null}})()`);
  if (desktopReportLost.path !== '/report-lost' || desktopReportLost.current !== 'I Lost Something') throw new Error(`Desktop I Lost Something active destination failed: ${JSON.stringify(desktopReportLost)}`);
  screenshots.push(await captureFullPage('report-lost-1440'));
  await evaluate('history.back()'); await sleep(700);
  const desktopReportLostBack = await evaluate('location.pathname');
  if (desktopReportLostBack !== '/') throw new Error(`Desktop browser Back after I Lost Something failed: ${desktopReportLostBack}`);
  results.navigation.push({ desktopNav, desktopDestination, desktopBack, desktopReportLostFound, desktopReportLost, desktopReportLostBack });
  // R2 — capture the complete Report Found and private Finder Tracking artboards
  // at desktop and phone widths. The tracking capture deliberately uses an
  // absent fragment so the audit exercises the safe invalid-link state without
  // inventing or exposing a bearer token.
  const r2Navigate = async (path) => {
    await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}${path}` });
    await sleep(1100);
  };
  await r2Navigate('/found');
  const foundDesktop = await evaluate(`({path:location.pathname,heading:document.querySelector('h1')?.innerText||''})`);
  if (foundDesktop.path !== '/found' || !foundDesktop.heading.toLowerCase().includes('report a found item')) throw new Error(`Report Found page did not mount: ${JSON.stringify(foundDesktop)}`);
  screenshots.push(await captureFullPage('report-found-1440'));
  await r2Navigate('/found/track');
  const trackingDesktop = await evaluate(`({path:location.pathname,heading:document.querySelector('h1')?.innerText||''})`);
  if (trackingDesktop.path !== '/found/track' || !trackingDesktop.heading.toLowerCase().includes('private tracking unavailable')) throw new Error(`Private Finder Tracking unavailable state did not mount safely: ${JSON.stringify(trackingDesktop)}`);
  screenshots.push(await captureFullPage('finder-tracking-1440'));
  // Phase 4.1 regression: a transient tracking outage must expose a retry
  // action; the same synthetic URL then recovers without revealing its token.
  const trackingModeStatus = await evaluate("fetch('/__audit/finder-tracking-mode?mode=error').then(response => response.status)");
  if (trackingModeStatus !== 204) throw new Error(`Finder tracking synthetic failure mode could not be enabled: HTTP ${trackingModeStatus}`);
  await r2Navigate('/found/track#' + 'A'.repeat(43));
  // Changing only a URL fragment is a same-document navigation. The tracking
  // component intentionally reads its bearer fragment once on mount, so force
  // a document reload to exercise the real initial-load path with the token.
  await call('Page.reload');
  await sleep(1100);
  const trackingRetryState = await evaluate(`({
    heading: document.querySelector('h1')?.innerText || '',
    alert: document.querySelector('[role="alert"]')?.innerText || '',
    retryVisible: [...document.querySelectorAll('button')].some(button => button.innerText.trim() === 'Try again'),
    tokenVisible: document.body.innerText.includes('AAAAAAAAAAAAAAAA'),
  })`);
  if (!trackingRetryState.retryVisible || !trackingRetryState.alert.includes('Check your connection') || trackingRetryState.tokenVisible) {
    throw new Error(`Finder tracking transient failure did not expose a safe retry: ${JSON.stringify(trackingRetryState)}`);
  }
  await evaluate("fetch('/__audit/finder-tracking-mode?mode=success')");
  const trackingRetryClicked = await evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(item=>item.innerText.trim()==='Try again');if(!button)return false;button.click();return true})()`);
  if (!trackingRetryClicked) throw new Error('Finder tracking retry action was not clickable');
  await sleep(900);
  const trackingRecovered = await evaluate(`({
    heading: document.querySelector('h1')?.innerText || '',
    itemVisible: document.body.innerText.includes('Synthetic found item'),
    retryGone: ![...document.querySelectorAll('button')].some(button => button.innerText.trim() === 'Try again'),
    tokenVisible: document.body.innerText.includes('AAAAAAAAAAAAAAAA'),
  })`);
  if (!trackingRecovered.itemVisible || !trackingRecovered.retryGone || trackingRecovered.tokenVisible) {
    throw new Error(`Finder tracking did not recover safely after retry: ${JSON.stringify(trackingRecovered)}`);
  }
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await r2Navigate('/found');
  const foundMobile = await evaluate(`({path:location.pathname,heading:document.querySelector('h1')?.innerText||'',scrollWidth:document.documentElement.scrollWidth,innerWidth})`);
  if (foundMobile.path !== '/found' || foundMobile.scrollWidth > foundMobile.innerWidth) throw new Error(`Report Found mobile layout overflowed or failed to mount: ${JSON.stringify(foundMobile)}`);
  screenshots.push(await captureFullPage('report-found-390'));
  await r2Navigate('/found/track');
  const trackingMobile = await evaluate(`({path:location.pathname,heading:document.querySelector('h1')?.innerText||'',scrollWidth:document.documentElement.scrollWidth,innerWidth})`);
  if (trackingMobile.path !== '/found/track' || trackingMobile.scrollWidth > trackingMobile.innerWidth) throw new Error(`Finder Tracking mobile layout overflowed or failed to mount: ${JSON.stringify(trackingMobile)}`);
  screenshots.push(await captureFullPage('finder-tracking-390'));
  await r2Navigate('/');
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  results.navigation.push({ r2: { foundDesktop, trackingDesktop, foundMobile, trackingMobile, trackingRetryState, trackingRecovered } });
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
      // GROUP B — the Browse artboard's hero action reads "Track my existing
      // claim" (sentence case). The selector matches the words, not the old
      // title-case label, so it follows the artboard.
      const clicked = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.includes('Track my existing claim')||e.textContent.includes('Track My')); if(!b) return false; b.click(); return true})()`);
      if (!clicked) throw new Error('Track my existing claim button not found');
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
  // PHASE 4.2 + 4.3 — authenticated dashboard acceptance with synthetic
  // localStorage tokens and synthetic API responses. The existing anonymous
  // Agent/Admin checks above remain intact; this second pass exercises the real
  // authenticated branches instead of mistaking the sign-in screen for a
  // dashboard acceptance result. The synthetic tokens never leave this local
  // server/browser profile and the server blocks external network access.
  const syntheticAgentToken = 'synthetic-agent-token-for-browser-audit-only';
  const syntheticAdminToken = 'eyJhbGciOiJub25lIn0.eyJyb2xlIjoiYWRtaW4iLCJ1c2VybmFtZSI6ImF1ZGl0LWFkbWluIiwidXNlcklkIjoiYXVkaXQtYWRtaW4ifQ.synthetic';
  await evaluate(`localStorage.setItem('agent_token', ${JSON.stringify(syntheticAgentToken)}); localStorage.setItem('admin_token', ${JSON.stringify(syntheticAdminToken)});`);
  await call('Page.reload'); await sleep(1400);
  for (const width of [390, 1366]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    await evaluate("window.setView('agent')"); await sleep(1100);
    const agentAuthenticated = await evaluate(`({
      width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      heading: document.querySelector('h1,h2')?.innerText || '',
      hasSyntheticProfile: document.body.innerText.includes('Synthetic Audit Agent'),
      hasAgentQueue: /agent queue/i.test(document.body.innerText),
      hasMaskedPayoutDestination: document.body.innerText.includes('••••••••5678'),
      exposesUnmaskedPayoutDestination: document.body.innerText.includes('254712345678'),
      hasSignInGate: /sign in to your agent account/i.test(document.body.innerText),
    })`);
    if (!agentAuthenticated.hasSyntheticProfile || !agentAuthenticated.hasMaskedPayoutDestination ||
        agentAuthenticated.exposesUnmaskedPayoutDestination || agentAuthenticated.hasSignInGate ||
        agentAuthenticated.scrollWidth > agentAuthenticated.width) {
      throw new Error(`Authenticated Agent Hub acceptance failed: ${JSON.stringify(agentAuthenticated)}`);
    }
    results.surfaces.push({ authenticated: true, view: 'agent', ...agentAuthenticated });
    screenshots.push(await captureFullPage(`agent-authenticated-${width}`));

    // Exercise the authenticated queue's failure and recovery path once at
    // desktop width. The server-side mode switch is a local synthetic route;
    // it never reaches the production API or changes application data.
    if (width === 1366) {
      await evaluate("fetch('/__audit/agent-queue-mode?mode=error')");
      await evaluate("window.setView('admin')"); await sleep(500);
      await evaluate("window.setView('agent')"); await sleep(900);
      const queueFailure = await evaluate(`({
        hasProfile: document.body.innerText.includes('Synthetic Audit Agent'),
        alert: document.querySelector('[role="alert"]')?.innerText || '',
        width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      })`);
      if (queueFailure.hasProfile || !queueFailure.alert || queueFailure.scrollWidth > queueFailure.width) {
        throw new Error(`Authenticated Agent queue error state failed: ${JSON.stringify(queueFailure)}`);
      }
      await evaluate("fetch('/__audit/agent-queue-mode?mode=success')");
      const retryClicked = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.innerText.trim()==='Try again');if(!b)return false;b.click();return true})()`);
      if (!retryClicked) throw new Error('Authenticated Agent queue Retry action was not found');
      await sleep(900);
      const queueRecovered = await evaluate(`({
        hasProfile: document.body.innerText.includes('Synthetic Audit Agent'),
        alert: !!document.querySelector('[role="alert"]'),
        width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      })`);
      if (!queueRecovered.hasProfile || queueRecovered.alert || queueRecovered.scrollWidth > queueRecovered.width) {
        throw new Error(`Authenticated Agent queue retry did not recover: ${JSON.stringify(queueRecovered)}`);
      }
      results.surfaces.push({ authenticated: true, view: 'agent', state: 'queue-retry', queueFailure, queueRecovered });
    }

    await evaluate("window.setView('admin')"); await sleep(1200);
    const adminAuthenticated = await evaluate(`({
      width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      headings: [...document.querySelectorAll('h1,h2')].map(e => e.innerText.trim()).filter(Boolean).slice(0, 12),
      hasOverview: /overview/i.test(document.body.innerText),
      hasAdminSignInGate: /administrator sign in|admin sign in|enter your administrator password/i.test(document.body.innerText),
    })`);
    if (!adminAuthenticated.hasOverview || adminAuthenticated.hasAdminSignInGate || adminAuthenticated.scrollWidth > adminAuthenticated.width) {
      throw new Error(`Authenticated Admin console acceptance failed: ${JSON.stringify(adminAuthenticated)}`);
    }
    results.surfaces.push({ authenticated: true, view: 'admin', ...adminAuthenticated });
    screenshots.push(await captureFullPage(`admin-authenticated-${width}`));

    // Phase 4.3 — exercise every Admin navigation destination, not merely Overview.
    // Synthetic API fixtures are zero-value/read-only; no mutation control is invoked.
    if (width === 1366) {
      const adminSections = [
        ['Overview', 'Overview'], ['Claims', 'Claims'], ['Ledger', 'Ledger'],
        ['Disputes & Refunds', 'Disputes'], ['Payout Integrity', 'Payout Integrity'],
        ['Payment Webhooks', 'Payment Webhook Deliveries'], ['Agent Hub', 'Agent Hub'],
        ['Found Items', 'Found Items'], ['Stranded Items', 'Stranded Items'],
        ['Lost Reports', 'Lost Reports'], ['Manual Review', 'Manual Review'],
        ['Notification Outbox', 'Notification Outbox'], ['Publication Activity', 'Publication Activity'],
        ['Categories & Fees', 'Categories & Fees'], ['Payment Strikes', 'Payment Strikes'],
        ['Account Security', 'Security & Access'], ['Audit Log', 'Audit Log'],
      ];
      const sectionResults = [];
      for (const [label, expectedHeading] of adminSections) {
        const selectedExpr = "(()=>{const nav=[...document.querySelectorAll('nav')].find(n=>n.getAttribute('aria-label')==='Admin sections');const button=nav&&[...nav.querySelectorAll('button')].find(b=>b.innerText.trim()===" + JSON.stringify(label) + ");if(!button)return false;button.click();return true})()";
        const selected = await evaluate(selectedExpr);
        if (!selected) throw new Error('Admin navigation item not found: ' + label);
        await sleep(180);
        const state = await evaluate("(()=>{const nav=[...document.querySelectorAll('nav')].find(n=>n.getAttribute('aria-label')==='Admin sections');const active=nav&&[...nav.querySelectorAll('button')].find(b=>b.getAttribute('aria-current')==='page');return {heading:document.querySelector('.r4m-admin-page-heading h1')?.innerText.trim()||'',active:active?.innerText.trim()||'',width:innerWidth,scrollWidth:document.documentElement.scrollWidth}})()");
        if (state.heading !== expectedHeading || state.active !== label || state.scrollWidth > state.width) {
          throw new Error('Admin section acceptance failed for ' + label + ': ' + JSON.stringify(state));
        }
        sectionResults.push({ label, ...state });
      }
      results.surfaces.push({ authenticated: true, view: 'admin', state: 'all-sections-navigation', sections: sectionResults });
    }
  }
  // GROUP G — assert actual browser-computed motion on the live StaffAuth
  // and Support routes. This runs in the same isolated Chromium acceptance job,
  // after the synthetic authenticated dashboard checks and before credentials
  // are discarded. It checks both the normal and reduced-motion media states.
  await evaluate("localStorage.removeItem('agent_token'); localStorage.removeItem('admin_token');");
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const motionRoutes = [
    { path: '/console', name: 'admin-staff-auth', root: '.r4m-admin-workspace[data-r4m-page="staff-auth"]', control: 'input', requiresEntrance: true, adminLayout: true },
    { path: '/console', name: 'admin-staff-auth-button', root: '.r4m-admin-workspace[data-r4m-page="staff-auth"]', control: '.r4m-staff-auth-card form button', expectedTransition: 'transform', requiresEntrance: true },
    { path: '/agent_portal', name: 'agent-staff-auth', root: '.r4m-ui[data-r4m-page="staff-auth"]', control: 'input', requiresEntrance: true },
    { path: '/agent_portal', name: 'agent-staff-auth-button', root: '.r4m-ui[data-r4m-page="staff-auth"]', control: '.r4m-agent-staff-auth-card button', expectedTransition: 'transform', requiresEntrance: true },
    { path: '/help', name: 'support-help', root: '.r4m-ui[data-r4m-page="support"]', control: 'button' },
    { path: '/help', name: 'support-help-search', root: '.r4m-ui[data-r4m-page="support"]', control: '#help-search', expectedTransition: 'border-color' },
    { path: '/help', name: 'support-public-navigation', root: '.r4m-ui[data-r4m-page="shell"]', control: '.links button', expectedTransition: 'color' },
    { path: '/privacy', name: 'support-privacy', root: '.r4m-ui[data-r4m-page="support"]', control: '.r4m-legal-toc a', expectedTransition: 'color' },
    { path: '/terms', name: 'support-terms', root: '.r4m-ui[data-r4m-page="support"]', control: '.r4m-legal-toc a', expectedTransition: 'color' },
    { path: '/activate-email?token=group-g-browser-fixture', name: 'support-customer-activation', root: '.r4m-ui[data-r4m-page="support"]', control: '[role="status"] svg', mockActivation: true, spinner: true },
    { path: '/activate-agent-email?token=group-g-browser-fixture', name: 'support-agent-activation', root: '.r4m-ui[data-r4m-page="support"]', control: '[role="status"] svg', mockActivation: true, spinner: true },
  ];
  results.motion = [];
  for (const route of motionRoutes) {
    if (route.mockActivation) {
      await call('Page.addScriptToEvaluateOnNewDocument', {
        source: `(()=>{const original=window.fetch;window.fetch=function(input,init){const url=typeof input==='string'?input:input?.url||'';if(url.endsWith('/api/customer/activate')||url.endsWith('/api/agents/activate'))return new Promise(()=>{});return original.apply(this,arguments);};})();`,
      });
    }
    await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}${route.path}` });
    await waitFor(async () => evaluate(`!!document.querySelector(${JSON.stringify(route.root)})`));
    const normal = await evaluate(`(()=>{
      const root=document.querySelector(${JSON.stringify(route.root)});
      const entrance=root?.querySelector('.rv');
      const control=root?.querySelector(${JSON.stringify(route.control)});
      return {
        root:!!root,
        entrance:!!entrance,
        animationName:entrance?getComputedStyle(entrance).animationName:'',
        animationDuration:entrance?getComputedStyle(entrance).animationDuration:'',
        transitionProperty:control?getComputedStyle(control).transitionProperty:'',
        transitionDuration:control?getComputedStyle(control).transitionDuration:'',
        spinnerAnimationName:root?.querySelector('[role="status"] svg') ? getComputedStyle(root.querySelector('[role="status"] svg')).animationName : '',
        adminCard: (()=>{const card=root?.querySelector('.r4m-staff-auth-card');if(!card)return null;const style=getComputedStyle(card);return {width:Math.round(card.getBoundingClientRect().width),padding:style.padding,borderRadius:style.borderRadius,background:style.backgroundColor,brand:!!root.querySelector('.r4m-staff-auth-brand'),auditNote:!!root.querySelector('.r4m-staff-auth-audit-note')};})(),
      };
    })()`);
    const expectedTransition = route.expectedTransition ||
      (route.control === 'input' ? 'border-color' : 'transform');
    if (!normal.root ||
        route.requiresEntrance && (!normal.entrance || normal.animationName !== 'r4m-rise' || normal.animationDuration !== '0.55s') ||
        (!route.spinner && !normal.transitionProperty.includes(expectedTransition)) ||
        route.spinner && normal.spinnerAnimationName !== 'r4m-spin' ||
        route.adminLayout && (!normal.adminCard || normal.adminCard.width !== 460 || normal.adminCard.padding !== '32px' || normal.adminCard.borderRadius !== '28px' || normal.adminCard.background !== 'rgb(255, 255, 255)' || !normal.adminCard.brand || !normal.adminCard.auditNote)) {
      throw new Error(`Group G computed motion missing on ${route.name}: ${JSON.stringify(normal)}`);
    }
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await sleep(80);
    const reduced = await evaluate(`(()=>{
      const root=document.querySelector(${JSON.stringify(route.root)});
      const entrance=root?.querySelector('.rv');
      const control=root?.querySelector(${JSON.stringify(route.control)});
      const style=control?getComputedStyle(control):null;
      return {
        animationName:entrance?getComputedStyle(entrance).animationName:'',
        animationDuration:entrance?getComputedStyle(entrance).animationDuration:'',
        transitionProperty:style?.transitionProperty ?? '',
        transitionDuration:style?.transitionDuration ?? '',
        spinnerAnimationName:root?.querySelector('[role="status"] svg') ? getComputedStyle(root.querySelector('[role="status"] svg')).animationName : '',
      };
    })()`);
    const durations = reduced.transitionDuration.split(',').map(value => Number.parseFloat(value.trim()));
    const transitionsDisabled = reduced.transitionProperty === 'none' ||
      (durations.length > 0 && durations.every(value => value <= 0.00001));
    const animationDisabled = reduced.animationDuration === '0s' ||
      Number.parseFloat(reduced.animationDuration) <= 0.00001;
    if (route.requiresEntrance && (reduced.animationName !== 'none' || !animationDisabled) ||
        !route.spinner && !transitionsDisabled || route.spinner && reduced.spinnerAnimationName !== 'none') {
      throw new Error(`Group G reduced-motion override missing on ${route.name}: ${JSON.stringify(reduced)}`);
    }
    results.motion.push({ route: route.name, normal, reduced });
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  }
  // Functional Help search and legal responsive layout checks (test-only UI actions).
  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/help` });
  await waitFor(async () => evaluate(`!!document.querySelector('#help-search')`));
  await evaluate(`(()=>{const input=document.querySelector('#help-search');if(!input)throw new Error('Help search input missing');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,'payment fee');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await waitFor(async () => evaluate(`(()=>{const sections=[...document.querySelectorAll('[data-r4m-page="support"] section[aria-labelledby^="help-"]')];return sections.filter(section=>!section.hidden).map(section=>section.getAttribute('aria-labelledby')).join(',') === 'help-fee-title'})()`));
  const filteredHelp = await evaluate(`(()=>{const sections=[...document.querySelectorAll('[data-r4m-page="support"] section[aria-labelledby^="help-"]')];return {total:sections.length,visible:sections.filter(section=>!section.hidden).map(section=>section.getAttribute('aria-labelledby'))};})()`);
  if (filteredHelp.total !== 7 || filteredHelp.visible.length !== 1 || filteredHelp.visible[0] !== 'help-fee-title') {
    throw new Error(`Group G Help search did not filter to the fee topic: ${JSON.stringify(filteredHelp)}`);
  }
  await evaluate(`(()=>{const input=document.querySelector('#help-search');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,'zzzznotfound');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-help-no-results')`));
  const noResults = await evaluate(`(()=>({visible:[...document.querySelectorAll('[data-r4m-page="support"] section[aria-labelledby^="help-"]')].filter(section=>!section.hidden).length,notice:!!document.querySelector('.r4m-help-no-results')}))()`);
  if (noResults.visible !== 0 || !noResults.notice) throw new Error(`Group G Help empty-search state missing: ${JSON.stringify(noResults)}`);

  await call('Runtime.evaluate', { expression: `window.dispatchEvent(new Event('offline'))` });
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-support-offline-overlay .r4m-support-offline-card')`), 3000);
  const offlineState = await evaluate(`(()=>{const button=document.querySelector('.r4m-support-offline-card button');const style=button?getComputedStyle(button):null;return {overlay:!!document.querySelector('.r4m-support-offline-overlay .r4m-support-offline-card'),nav:!!document.querySelector('.links'),footer:!!document.querySelector('footer'),searchValue:document.querySelector('#help-search')?.value??null,transition:style?.transitionProperty??''};})()`);
  if (!offlineState.overlay || !offlineState.nav || offlineState.footer || offlineState.searchValue !== 'zzzznotfound' || !offlineState.transition.includes('transform')) {
    throw new Error(`Group G offline state did not preserve the current page: ${JSON.stringify(offlineState)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const offlineReduced = await evaluate(`(()=>{const button=document.querySelector('.r4m-support-offline-card button');const style=button?getComputedStyle(button):null;return {property:style?.transitionProperty??'',duration:style?.transitionDuration??''};})()`);
  if (offlineReduced.property !== 'none' && offlineReduced.duration.split(',').some(value => parseFloat(value) > 0.00001)) {
    throw new Error(`Group G offline reduced-motion transition is active: ${JSON.stringify(offlineReduced)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [] });
  await call('Runtime.evaluate', { expression: `window.dispatchEvent(new Event('online'))` });
  await waitFor(async () => evaluate(`!document.querySelector('.r4m-support-offline-overlay')`));
  const onlineState = await evaluate(`(()=>({overlay:!!document.querySelector('.r4m-support-offline-overlay'),searchValue:document.querySelector('#help-search')?.value??null}))()`);
  if (onlineState.overlay || onlineState.searchValue !== 'zzzznotfound') {
    throw new Error(`Group G reconnect did not restore the same page state: ${JSON.stringify(onlineState)}`);
  }

  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/privacy` });
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-legal-layout .r4m-legal-article')`));
  const legalDesktop = await evaluate(`(()=>{const layout=document.querySelector('.r4m-legal-layout');const toc=document.querySelector('.r4m-legal-toc');const article=document.querySelector('.r4m-legal-article');return {display:layout?getComputedStyle(layout).display:'',columns:layout?getComputedStyle(layout).gridTemplateColumns:'',tocPosition:toc?getComputedStyle(toc).position:'',article:!!article};})()`);
  if (legalDesktop.display !== 'grid' || legalDesktop.tocPosition !== 'sticky' || !legalDesktop.article) {
    throw new Error(`Group G legal desktop layout mismatch: ${JSON.stringify(legalDesktop)}`);
  }
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(100);
  const legalMobile = await evaluate(`(()=>{const layout=document.querySelector('.r4m-legal-layout');const toc=document.querySelector('.r4m-legal-toc');return {columns:layout?getComputedStyle(layout).gridTemplateColumns:'',tocPosition:toc?getComputedStyle(toc).position:'',width:Math.round(document.querySelector('.r4m-legal-document').getBoundingClientRect().width)};})()`);
  if (legalMobile.tocPosition !== 'static' || legalMobile.width > 390 || legalMobile.width < 300) {
    throw new Error(`Group G legal mobile layout mismatch: ${JSON.stringify(legalMobile)}`);
  }
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // Exercise real StaffAuth state branches with test-only API responses. No
  // production auth rule or endpoint is changed by these browser fixtures.
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const original=window.fetch;window.fetch=function(input,init){const url=typeof input==='string'?input:input?.url||'';const fixture=localStorage.getItem('__group_g_admin_fixture');const json=(body,status,headers={})=>Promise.resolve(new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json',...headers}}));if(url.endsWith('/api/auth/admin-login')){if(fixture==='wrong')return json({error:'Incorrect administrator credentials.'},401);if(fixture==='twofa')return json({requiresTwoFactor:true,pendingToken:'group-g-pending-fixture'},200);if(fixture==='locked')return json({error:'Too many administrator sign-in attempts. Please wait 15 minutes and try again.'},429,{'Retry-After':'900'});}if(url.endsWith('/api/auth/admin-login/verify-2fa')&&fixture==='twofa')return json({error:'Incorrect 2FA code.'},401);if(url.endsWith('/api/admin/dashboard')&&fixture==='expired')return json({error:'Administrator session expired.'},401);return original.apply(this,arguments);};})();`,
  });

  const setAdminFixture = async (fixture, token = '') => {
    await call('Runtime.evaluate', { expression: `localStorage.setItem('__group_g_admin_fixture', '${fixture}');localStorage.removeItem('admin_token');if('${token}')localStorage.setItem('admin_token','${token}');` });
    await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/console` });
    await waitFor(async () => evaluate(`!!document.querySelector('.r4m-staff-auth-card')`));
  };
  const fillAdminField = async (id, value) => evaluate(`(()=>{const input=document.getElementById('${id}');if(!input)throw new Error('Missing admin field ${id}');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,'${value}');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const submitAdminForm = async () => evaluate(`(()=>{const form=document.querySelector('.r4m-staff-auth-card form');if(!form)throw new Error('Admin auth form missing');form.requestSubmit();})()`);

  await setAdminFixture('wrong');
  await fillAdminField('admin-username','design.admin');
  await fillAdminField('admin-passcode','wrong-password-fixture');
  await submitAdminForm();
  await waitFor(async () => evaluate(`document.querySelector('[role="alert"]')?.textContent?.includes('Incorrect administrator credentials')`));
  const adminWrong = await evaluate(`(()=>({heading:document.querySelector('.r4m-staff-auth-card h1')?.textContent?.trim(),stage:document.querySelector('.r4m-staff-auth-stage')?.textContent?.trim(),error:document.querySelector('[role="alert"]')?.textContent?.trim(),form:!!document.querySelector('.r4m-staff-auth-card form')}))()`);
  if (adminWrong.heading !== 'Admin Authentication' || adminWrong.stage !== 'Sign in' || !adminWrong.error?.includes('Incorrect administrator credentials') || !adminWrong.form) {
    throw new Error(`Group G admin wrong-credentials state mismatch: ${JSON.stringify(adminWrong)}`);
  }

  await setAdminFixture('twofa');
  await fillAdminField('admin-username','design.admin');
  await fillAdminField('admin-passcode','correct-password-fixture');
  await submitAdminForm();
  await waitFor(async () => evaluate(`!!document.querySelector('#admin-2fa-code')`));
  const adminTwoFactor = await evaluate(`(()=>({heading:document.querySelector('.r4m-staff-auth-card h1')?.textContent?.trim(),stage:document.querySelector('.r4m-staff-auth-stage')?.textContent?.trim(),code:!!document.querySelector('#admin-2fa-code'),pending:!localStorage.getItem('admin_token')}))()`);
  if (adminTwoFactor.heading !== 'Admin Authentication' || adminTwoFactor.stage !== 'Two-step check' || !adminTwoFactor.code || !adminTwoFactor.pending) {
    throw new Error(`Group G admin 2FA state mismatch: ${JSON.stringify(adminTwoFactor)}`);
  }
  await fillAdminField('admin-2fa-code','123456');
  await submitAdminForm();
  await waitFor(async () => evaluate(`document.querySelector('[role="alert"]')?.textContent?.includes('Incorrect 2FA code')`));
  const adminTwoFactorError = await evaluate(`(()=>({heading:document.querySelector('.r4m-staff-auth-card h1')?.textContent?.trim(),stage:document.querySelector('.r4m-staff-auth-stage')?.textContent?.trim(),error:document.querySelector('[role="alert"]')?.textContent?.trim(),code:!!document.querySelector('#admin-2fa-code')}))()`);
  if (adminTwoFactorError.heading !== 'Admin Authentication' || adminTwoFactorError.stage !== 'Two-step check' || !adminTwoFactorError.error?.includes('Incorrect 2FA code') || !adminTwoFactorError.code) {
    throw new Error(`Group G admin 2FA error state mismatch: ${JSON.stringify(adminTwoFactorError)}`);
  }

  await setAdminFixture('locked');
  await fillAdminField('admin-username','design.admin');
  await fillAdminField('admin-passcode','wrong-password-fixture');
  await submitAdminForm();
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-staff-auth-lockout')`));
  const adminLocked = await evaluate(`(()=>({heading:document.querySelector('.r4m-staff-auth-lockout h2')?.textContent,timer:document.querySelector('.r4m-staff-auth-lockout-timer strong')?.textContent,disabled:!!document.querySelector('.r4m-staff-auth-lockout button:disabled'),form:!!document.querySelector('.r4m-staff-auth-card form')}))()`);
  if (adminLocked.heading !== 'Sign-in temporarily limited' || adminLocked.timer !== '15:00' || !adminLocked.disabled || adminLocked.form) {
    throw new Error(`Group G admin lockout state mismatch: ${JSON.stringify(adminLocked)}`);
  }

  await setAdminFixture('expired','expired-admin-session-fixture');
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-staff-auth-expired')`));
  const adminExpired = await evaluate(`(()=>({heading:document.querySelector('.r4m-staff-auth-expired h2')?.textContent,h1Count:document.querySelectorAll('h1').length,copy:document.querySelector('.r4m-staff-auth-expired-copy')?.textContent,action:document.querySelector('.r4m-staff-auth-expired button')?.textContent?.trim(),form:!!document.querySelector('.r4m-staff-auth-card form')}))()`);
  if (adminExpired.heading !== 'Your session ended' || adminExpired.h1Count !== 1 || !adminExpired.copy?.includes('session has expired') || adminExpired.action !== 'Sign in again' || adminExpired.form) {
    throw new Error(`Group G admin expired-session state mismatch: ${JSON.stringify(adminExpired)}`);
  }
  await evaluate(`document.querySelector('.r4m-staff-auth-expired button')?.click()`);
  await waitFor(async () => evaluate(`!!document.querySelector('.r4m-staff-auth-card form')`));
  if (!await evaluate(`!!document.querySelector('.r4m-staff-auth-card form')`)) {
    throw new Error('Group G expired-session recovery did not return to the password form');
  }
  await call('Runtime.evaluate', { expression: `localStorage.removeItem('__group_g_admin_fixture');localStorage.removeItem('admin_token');` });

  // Agent phone/code/error states use the unchanged AgentView handlers.
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const original=window.fetch;window.fetch=function(input,init){const url=typeof input==='string'?input:input?.url||'';const fixture=localStorage.getItem('__group_g_agent_fixture');const json=(body,status=200)=>Promise.resolve(new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}}));if(url.endsWith('/api/auth/request-otp'))return json({success:true,message:'Verification code sent.'});if(url.endsWith('/api/auth/verify-otp')&&fixture==='error')return json({error:'Invalid or expired verification code. Please request a new code.'},400);return original.apply(this,arguments);};})();`,
  });
  const setAgentFixture = async (fixture) => {
    await call('Runtime.evaluate', { expression: `localStorage.setItem('__group_g_agent_fixture','${fixture}');localStorage.removeItem('agent_token');` });
    await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/agent_portal` });
    await waitFor(async () => evaluate(`!!document.querySelector('.r4m-agent-staff-auth-card')`));
  };
  await setAgentFixture('phone');
  const agentPhoneState = await evaluate(`(()=>({phone:!!document.querySelector('#agent-phone'),split:!!document.querySelector('.r4m-agent-staff-auth-left'),nav:!!document.querySelector('.links'),footer:!!document.querySelector('footer')}))()`);
  if (!agentPhoneState.phone || !agentPhoneState.split || agentPhoneState.nav || agentPhoneState.footer) {
    throw new Error(`Group G agent phone state mismatch: ${JSON.stringify(agentPhoneState)}`);
  }
  await fillAdminField('agent-phone','0712345678');
  await evaluate(`document.querySelector('.r4m-agent-staff-auth-card form')?.requestSubmit()`);
  await waitFor(async () => evaluate(`!!document.querySelector('#agent-otp')`));
  const agentCodeState = await evaluate(`(()=>({code:!!document.querySelector('#agent-otp'),resend:document.body.innerText.includes('Resend'),different:document.body.innerText.toLowerCase().includes('different number')}))()`);
  if (!agentCodeState.code || !agentCodeState.resend || !agentCodeState.different) {
    throw new Error(`Group G agent code state mismatch: ${JSON.stringify(agentCodeState)}`);
  }
  await setAgentFixture('error');
  await fillAdminField('agent-phone','0712345678');
  await evaluate(`document.querySelector('.r4m-agent-staff-auth-card form')?.requestSubmit()`);
  await waitFor(async () => evaluate(`!!document.querySelector('#agent-otp')`));
  await fillAdminField('agent-otp','1234');
  await evaluate(`document.querySelector('.r4m-agent-staff-auth-card form')?.requestSubmit()`);
  await waitFor(async () => evaluate(`document.querySelector('[role="alert"]')?.textContent?.includes('Invalid or expired verification code')`));
  const agentErrorState = await evaluate(`(()=>({code:!!document.querySelector('#agent-otp'),error:document.querySelector('[role="alert"]')?.textContent?.trim()}))()`);
  if (!agentErrorState.code || !agentErrorState.error?.includes('Invalid or expired verification code')) {
    throw new Error(`Group G agent error state mismatch: ${JSON.stringify(agentErrorState)}`);
  }
  await call('Runtime.evaluate', { expression: `localStorage.removeItem('__group_g_agent_fixture');localStorage.removeItem('agent_token');` });

  // Customer and agent activation result states. The spinner/loading state is
  // already tested above with a pending promise that does not hold network-idle.
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const original=window.fetch;window.fetch=function(input,init){const url=typeof input==='string'?input:input?.url||'';const fixture=localStorage.getItem('__group_g_activation_fixture');const json=(body,status=200)=>Promise.resolve(new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}}));if(url.endsWith('/api/customer/activate'))return fixture==='expired'?json({error:'Invalid or expired activation token.'},400):json({success:true},200);if(url.endsWith('/api/agents/activate'))return json({operational:true},200);return original.apply(this,arguments);};})();`,
  });
  const setActivationFixture = async (fixture, path) => {
    await call('Runtime.evaluate', { expression: `localStorage.setItem('__group_g_activation_fixture','${fixture}');` });
    await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}${path}` });
    await sleep(650);
  };
  await setActivationFixture('success','/activate-email?token=group-g-customer-fixture');
  const customerActivated = await evaluate(`(()=>{const button=document.querySelector('.r4m-customer-activation-page button');return {heading:document.querySelector('.r4m-customer-activation-page h1')?.textContent?.trim()||'',transition:button?getComputedStyle(button).transitionProperty:''};})()`);
  if (customerActivated.heading !== 'Your account is ready' || !customerActivated.transition.includes('transform')) throw new Error(`Group G customer activation success state mismatch: ${JSON.stringify(customerActivated)}`);
  await setActivationFixture('expired','/activate-email?token=group-g-customer-fixture');
  const customerExpired = await evaluate(`document.querySelector('.r4m-customer-activation-page h1')?.textContent?.trim()||''`);
  if (customerExpired !== 'This activation link cannot be used') throw new Error(`Group G customer activation expired state mismatch: ${customerExpired}`);
  await setActivationFixture('agent','/activate-agent-email?token=group-g-agent-fixture');
  const agentActivated = await evaluate(`(()=>{const button=document.querySelector('.r4m-agent-activation-page button');return {heading:document.querySelector('.r4m-agent-activation-page h1')?.textContent?.trim()||'',transition:button?getComputedStyle(button).transitionProperty:''};})()`);
  if (!agentActivated.heading.toLowerCase().includes('agent email is verified') || !agentActivated.transition.includes('transform')) throw new Error(`Group G agent activation state mismatch: ${JSON.stringify(agentActivated)}`);
  await call('Runtime.evaluate', { expression: `localStorage.removeItem('__group_g_activation_fixture');` });

  // The actual ErrorBoundary is reached by aborting only the lazy HelpView chunk.
  await call('Network.clearBrowserCache', {});
  await call('Network.setBlockedURLs', { urls: ['*HelpView-*.js'] });
  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/help` });
  await sleep(900);
  const crashState = await evaluate(`(()=>{const button=document.querySelector('.r4m-support-crash-retry');return {heading:document.querySelector('.r4m-support-crash h1')?.textContent,copy:document.querySelector('.r4m-support-crash-copy')?.textContent,detailsOpen:document.querySelector('.r4m-support-crash-details')?.open??null,footer:!!document.querySelector('footer'),nav:!!document.querySelector('.links'),retry:button?.getAttribute('aria-label'),transition:button?getComputedStyle(button).transitionProperty:''};})()`);
  if (crashState.heading !== 'Something went wrong' || !crashState.copy?.includes('runtime exception') ||
      crashState.detailsOpen !== false || crashState.footer || !crashState.nav || crashState.retry !== 'Reload Application' || !crashState.transition.includes('transform')) {
    throw new Error(`Group G ErrorBoundary crash state mismatch: ${JSON.stringify(crashState)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const crashReduced = await evaluate(`(()=>{const button=document.querySelector('.r4m-support-crash-retry');const style=button?getComputedStyle(button):null;return {property:style?.transitionProperty??'',duration:style?.transitionDuration??''};})()`);
  if (crashReduced.property !== 'none' && crashReduced.duration.split(',').some(value => parseFloat(value) > 0.00001)) {
    throw new Error(`Group G crash reduced-motion transition is active: ${JSON.stringify(crashReduced)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [] });
  await call('Network.setBlockedURLs', { urls: [] });
  await call('Runtime.evaluate', { expression: `localStorage.removeItem('__group_g_admin_fixture');localStorage.removeItem('__group_g_agent_fixture');localStorage.removeItem('__group_g_activation_fixture');` });

  await call('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/__group_g_unknown_route_fixture__` });
  await sleep(500);
  const notFoundPage = await evaluate(`(()=>{const root=document.querySelector('.r4m-support-not-found');const buttons=[...root?.querySelectorAll('button')||[]];return {title:document.title,nav:!!document.querySelector('header.nav .links'),code:root?.querySelector('.r4m-support-not-found-code')?.textContent?.replace(/\\s+/g,''),heading:root?.querySelector('h1')?.textContent,home:buttons.some(button=>button.textContent.includes('Back to home')),browse:buttons.some(button=>button.textContent.includes('Browse found items')),footer:!!document.querySelector('footer'),robots:document.querySelector('meta[name="robots"]')?.content,reflected:document.body.innerText.includes('__group_g_unknown_route_fixture__'),transition:buttons[0]?getComputedStyle(buttons[0]).transitionProperty:''};})()`);
  if (notFoundPage.title !== 'Page not found | Return4me' || !notFoundPage.nav || notFoundPage.code !== '404' ||
      notFoundPage.heading !== 'We could not find that page' || !notFoundPage.home || !notFoundPage.browse ||
      notFoundPage.footer || notFoundPage.robots !== 'noindex, nofollow' || notFoundPage.reflected || !notFoundPage.transition.includes('transform')) {
    throw new Error(`Group G static 404 artboard mismatch: ${JSON.stringify(notFoundPage)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const notFoundReduced = await evaluate(`(()=>{const button=document.querySelector('.not-found a.btn-p');const style=button?getComputedStyle(button):null;return {property:style?.transitionProperty??'',duration:style?.transitionDuration??''};})()`);
  if (notFoundReduced.property !== 'none' && notFoundReduced.duration.split(',').some(value => parseFloat(value) > 0.00001)) {
    throw new Error(`Group G 404 reduced-motion transition is active: ${JSON.stringify(notFoundReduced)}`);
  }
  await call('Emulation.setEmulatedMedia', { features: [] });

  // Synthetic credentials have already been removed above; do not restore them.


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