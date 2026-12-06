import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const navbar = read('src/components/Navbar.tsx');
const app = read('src/App.tsx');
const home = read('src/components/HomeView.tsx');
const css = read('src/index.css');
const input = read('src/components/ui/Input.tsx');
const select = read('src/components/ui/Select.tsx');
const textarea = read('src/components/ui/Textarea.tsx');

describe('Return4me homepage and shared UI refresh', () => {
  it('keeps the original wordmark and routes Register to agent registration', () => {
    // GROUP A — this now asserts artboard markup: Register is the artboard's
    // `.btn btn-p` in the action tray, and it still registers an agent.
    expect(navbar).toContain('/assets/logo_wordmark_transparent.png');
    expect(navbar).toContain('Register as a Return4me agent');
    expect(app).toContain("onRegisterAgent={() => navigate('/agent_portal', 'agent')}");
  });

  it('uses the artboard hero and the existing responsive Return4me photography', () => {
    // GROUP A — this now asserts artboard markup: the hero is the artboard's
    // 640px panel (not the retired 500/560/640 Tailwind ladder) and the
    // photograph is the artboard's own responsive srcSet. The palette/scrim
    // contracts are asserted where they now live.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(home).toContain("minHeight: '640px'");
    expect(home).toContain('return4me-hero-found-id-nairobi-430w.webp 430w');
    expect(home).toContain('return4me-hero-found-id-nairobi');
    expect(home).toContain('sizes="(max-width: 760px) 100vw, 1216px"');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,33,21,.92)');
    expect(css).toContain("html[data-theme='dark']");
  });

  it('keeps both hero actions legible and the hero free of payment marketing', () => {
    // GROUP A — this now asserts artboard markup: the hero's two actions are the
    // artboard's `.btn btn-o` / `.btn btn-l`, which are the same "one solid, one
    // outline" pair the carousel expressed with Button variants, and the hero
    // still says nothing about payment support.
    const hero = home.slice(
      home.indexOf('className="search rv d3"'),
      home.indexOf('<HomeMockupSections'),
    );
    expect(hero).toContain('className="btn btn-o"');
    expect(hero).toContain('className="btn btn-l"');
    expect(hero).not.toContain('variant="accent"');
    expect(home).not.toContain('M-Pesa Supported');
    expect(home).not.toContain('CreditCard');
    expect(home).not.toContain('escrow');
  });

  it('keeps shared fields readable, consistent and accessible', () => {
    for (const source of [input, select, textarea]) {
      expect(source).toContain('text-small font-semibold tracking-[0.01em]');
      expect(source).toContain('hover:border-[var(--appearance-border-strong)]');
      expect(source).toContain('shadow-sm');
    }
    expect(input).toContain('h-12');
    expect(select).toContain('h-12');
    expect(textarea).toContain('min-h-[112px]');
    expect(input).toContain('aria-invalid={error ? true : undefined}');
  });
});


describe('mockup-aligned homepage hero search', () => {
  it('renders the accessible search field in the hero and forwards the query to the existing marketplace', () => {
    expect(home).toContain('aria-label="Search found items"');
    expect(home).toContain('id="home-hero-search"');
    expect(home).toContain('searchRequest={heroSearchQuery}');
    expect(home).toContain("scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })");
  });

  it('applies hero searches to the existing public item result set without introducing a new endpoint', () => {
    const marketplace = read('src/components/HomeMarketplace.tsx');
    expect(marketplace).toContain('searchRequest?: string');
    expect(marketplace).toContain('if (typeof searchRequest === \'string\') setQuery(searchRequest)');
    expect(marketplace).toContain('const normalizedQuery = query.trim().toLocaleLowerCase(\'en\')');
  });

  it('uses the artboard display scale and larger hero while preserving the original logo and reduced-motion support', () => {
    // GROUP A — this now asserts artboard markup: the display step is the
    // artboard's own 72px headline (the locked `--text-hero-display` ladder is
    // still asserted to exist for the surfaces that use it), the hero keeps its
    // 640px composition and the reduced-motion escape.
    expect(home).toContain("fontSize: '72px'");
    expect(read('src/index.css')).toContain('--text-hero-display: clamp(2.75rem, 5vw, 4.5rem)');
    expect(home).toContain("minHeight: '640px'");
    expect(home).toContain("reducedMotion ? 'auto' : 'smooth'");
    expect(read('src/components/Navbar.tsx')).toContain('/assets/logo_wordmark_transparent.png');
  });
});
