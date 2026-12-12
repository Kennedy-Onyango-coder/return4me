import { describe, expect, it } from 'vitest';
import {
  EMAIL_THEME,
  emailHeading,
  emailParagraph,
  escapeHtml,
  renderEmailDocument,
} from '../emailTemplates.ts';

describe('shared transactional email document', () => {
  it('renders the shared responsive 600px document shell', () => {
    const html = renderEmailDocument({
      preheader: 'Your Return4me verification link',
      title: 'Confirm your email',
      headerLabel: 'Verification',
      content: emailHeading('Confirm your email') +
        emailParagraph('Use the secure link below to finish setting up your account.'),
    });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<table role="presentation" width="600"');
    expect(html).toContain('max-width:600px');
    expect(html).toContain('Return4me');
    expect(html).toContain('Verification');
    expect(html).toContain('Confirm your email');
    expect(html).toContain(EMAIL_THEME.supportEmail);
  });

  it('escapes untrusted text before placing it in the document shell', () => {
    const html = renderEmailDocument({
      preheader: 'Account update',
      title: 'Account update',
      content: emailParagraph(escapeHtml('<img src=x onerror=alert(1)>')),
    });

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('onerror=alert(1)>');
  });

  it('keeps transactional email self-contained without remote image beacons', () => {
    const html = renderEmailDocument({
      preheader: 'A secure account update',
      title: 'Account update',
      content: emailHeading('Account update'),
    });

    expect(html).not.toMatch(/<img\b/i);
    expect(html).not.toMatch(/<script\b/i);
    expect(html).toContain('color-scheme:light');
    expect(html).toContain('Automated message: never reply with your ID number');
  });
});
