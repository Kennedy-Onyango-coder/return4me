import React from 'react';
import {
  ArrowUpRight,
  FileText,
  HelpCircle,
  LockKeyhole,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  UserRoundPlus,
} from 'lucide-react';
import type { PublicViewName } from '../utils/publicRoutes';

interface PublicFooterProps {
  onNavigate: (view: PublicViewName) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onFeeSchedule: () => void;
}

interface FooterActionProps {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
}

function FooterAction({ children, onClick, icon }: FooterActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex min-h-11 w-fit items-center gap-2 rounded-small text-left text-body font-medium text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-primary)]"
    >
      {icon && <span className="text-[var(--appearance-primary)]" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
      <ArrowUpRight
        size={14}
        aria-hidden="true"
        className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </button>
  );
}

/**
 * Public information architecture and contact surface.
 *
 * Kept outside App so the public footer can evolve independently while the
 * dashboard shell remains intentionally free of public navigation chrome.
 */
export default function PublicFooter({
  onNavigate,
  onPrivacy,
  onTerms,
  onFeeSchedule,
}: PublicFooterProps) {
  return (
    <footer className="r4m-public-footer foot relative isolate overflow-hidden border-t border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--appearance-primary)] to-transparent opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -top-36 h-80 w-80 rounded-full border border-[var(--appearance-primary)] opacity-[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full border border-[var(--appearance-primary)] opacity-[0.08]"
      />

      <div className="wrap relative mx-auto max-w-7xl px-5 pb-6 pt-12 sm:px-12 sm:pt-16">
        <div className="grid gap-12 border-b border-[var(--appearance-border)] pb-11 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] lg:gap-16">
          <div className="max-w-md">
            <div className="flex min-h-12 flex-col items-start justify-center gap-2">
              <img
                src="/assets/logo_wordmark_transparent.png"
                alt="Return4me"
                width={320}
                height={72}
                decoding="async"
                className="h-10 w-auto max-w-full object-contain object-left"
              />
              <p className="text-caption font-semibold uppercase tracking-[0.16em] text-[var(--appearance-text-muted)]">
                Lost &amp; found coordination
              </p>
            </div>

            <p className="mt-6 text-section font-bold leading-tight tracking-tight text-[var(--appearance-text-primary)]">
              A more considered way to bring lost and found together.
            </p>
            <p className="mt-3 max-w-sm text-body leading-relaxed text-[var(--appearance-text-muted)]">
              Report lost items, share what you have found and coordinate verified physical handovers through approved agents.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2 text-caption font-semibold text-[var(--appearance-text-muted)]">
              <ShieldCheck size={15} className="text-[var(--appearance-primary)]" aria-hidden="true" />
              A clearer, accountable handover process
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 sm:gap-x-10">
            <nav aria-label="Explore Return4me">
              <h2 className="text-caption font-bold uppercase tracking-[0.16em] text-[var(--appearance-text-primary)]">
                Explore
              </h2>
              <div className="mt-4 flex flex-col items-start gap-1">
                <FooterAction onClick={() => onNavigate('owner')} icon={<Search size={15} />}>
                  I lost something
                </FooterAction>
                <FooterAction onClick={() => onNavigate('finder')} icon={<MapPin size={15} />}>
                  I found something
                </FooterAction>
                <FooterAction onClick={() => onNavigate('becomeAgent')} icon={<UserRoundPlus size={15} />}>
                  Become an agent
                </FooterAction>
              </div>
            </nav>

            <nav aria-label="Information and policies">
              <h2 className="text-caption font-bold uppercase tracking-[0.16em] text-[var(--appearance-text-primary)]">
                Information
              </h2>
              <div className="mt-4 flex flex-col items-start gap-1">
                <FooterAction onClick={() => onNavigate('help')} icon={<HelpCircle size={15} />}>
                  Help &amp; FAQ
                </FooterAction>
                <a href="/legal/index.html#terms" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Terms of Service</a>
                <a href="/legal/index.html#privacy" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Privacy Policy</a>
                <a href="/legal/index.html#finder" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Finder Privacy Notice</a>
                <a href="/legal/index.html#agent-agreement" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Agent Partner Agreement</a>
                <a href="/legal/index.html#agent-code" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Agent Code of Conduct</a>
                <a href="/legal/index.html#fees" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Fees, Payments &amp; Refunds</a>
                <a href="/legal/index.html#claims" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Claims &amp; Handover</a>
                <a href="/legal/index.html#listings" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Public Listings &amp; Images</a>
                <a href="/legal/index.html#complaints" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Complaints</a>
                <a href="/legal/index.html#cookies" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Cookies &amp; Browser Storage</a>
                <FooterAction onClick={onFeeSchedule} icon={<FileText size={15} />}>
                  Fee schedule
                </FooterAction>
                <a href="/privacy" className="inline-flex min-h-[44px] items-center text-body font-medium text-[var(--appearance-text-muted)] hover:text-[var(--appearance-primary)]">Data access and erasure request</a>
              </div>
            </nav>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="text-caption font-bold uppercase tracking-[0.16em] text-[var(--appearance-text-primary)]">
                Get in touch
              </h2>
              <p className="mt-4 max-w-[15rem] text-body leading-relaxed text-[var(--appearance-text-muted)]">
                Questions about using the service or how your information is handled?
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <a
                  href="mailto:support@return4me.co.ke"
                  className="inline-flex min-h-11 w-fit items-center gap-2 rounded-small text-body font-semibold text-[var(--appearance-primary)] hover:underline"
                >
                  <Mail size={15} aria-hidden="true" />
                  Support
                </a>
                <a
                  href="mailto:privacy@return4me.co.ke"
                  className="inline-flex min-h-11 w-fit items-center gap-2 rounded-small text-body font-semibold text-[var(--appearance-primary)] hover:underline"
                >
                  <LockKeyhole size={15} aria-hidden="true" />
                  Privacy requests
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-5 text-caption text-[var(--appearance-text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Return4me. All rights reserved.</p>
          <div className="flex flex-col gap-1 sm:items-end">
            <p className="font-medium">Return4me is operated by Elligrace Technologies Limited.</p>
            <p>Designed for clearer lost-and-found coordination in Kenya.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
