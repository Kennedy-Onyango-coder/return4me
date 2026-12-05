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
    expect(navbar).toContain('/assets/logo_wordmark_transparent.png');
    expect(navbar).toContain('Register as a Return4me agent');
    expect(navbar).toContain('Register as an Agent');
    expect(app).toContain("onRegisterAgent={() => navigate('/agent_portal', 'agent')}");
  });

  it('uses a compact editorial hero and existing responsive Return4me photography', () => {
    expect(home).toContain('min-h-[350px]');
    expect(home).toContain('sm:min-h-[380px] sm:px-12 sm:py-10');
    expect(home).toContain('lg:min-h-[410px]');
    expect(home).toContain('`/assets/${s.img}-430w.webp`');
    expect(home).toContain('return4me-hero-found-id-nairobi');
    expect(home).toContain('md:w-[58%]');
    expect(css).toContain('fade left instead of washing over the centre-right image.');
    expect(css).toContain("html[data-theme='dark'] .r4m-hero-scrim");
  });

  it('keeps both hero actions legible and the trust strip free of payment marketing', () => {
    const hero = home.slice(
      home.indexOf('aria-roledescription="carousel"'),
      home.indexOf("Vetted Agents Only"),
    );
    expect(hero).toContain('variant="primary"');
    expect(hero).toContain('variant="outline"');
    expect(hero).not.toContain('variant="inverse"');
    expect(home).not.toContain('M-Pesa Supported');
    expect(home).not.toContain('CreditCard');
    expect(css).toContain('rgba(253, 248, 238, 0.58) 43%');
    expect(css).toContain('rgba(253, 248, 238, 0.08) 64%');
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

  it('uses the mockup display scale and larger editorial hero while preserving the original logo and reduced-motion support', () => {
    expect(home).toContain('text-hero-display');
    expect(read('src/index.css')).toContain('--text-hero-display: clamp(2.75rem, 5vw, 4.5rem)');
    expect(home).toContain('lg:min-h-[640px]');
    expect(home).toContain('reducedMotion ? \'auto\' : \'smooth\'');
    expect(read('src/components/Navbar.tsx')).toContain('/assets/logo_wordmark_transparent.png');
  });
});
