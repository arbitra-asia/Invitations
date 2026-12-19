import React, { useEffect } from 'react';
import { ensureThemeFonts } from '../../utils/themeFonts';

type BoneProps = {
  className?: string;
  round?: boolean;
};

export const PaperBone: React.FC<BoneProps> = ({ className = '', round = false }) => (
  <span className={`paper-bone${round ? ' paper-bone--round' : ''} ${className}`.trim()} aria-hidden="true" />
);

export const PaperFoilRule: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`paper-foil-rule ${className}`.trim()} aria-hidden="true" />
);

export const PaperBusyMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`paper-busy-mark ${className}`.trim()} aria-hidden="true" />
);

const LoadShell: React.FC<{
  label: string;
  children: React.ReactNode;
  compact?: boolean;
}> = ({ label, children, compact = false }) => {
  useEffect(() => {
    ensureThemeFonts(['cormorant', 'dm-sans']);
  }, []);

  return (
    <div
      className={`paper-load-shell${compact ? ' paper-load-shell--compact' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      {children}
      <p className="paper-load-label">{label}</p>
    </div>
  );
};

export const GuestCardSkeleton: React.FC<{ label?: string; compact?: boolean }> = ({
  label = 'Preparing invitation…',
  compact = false,
}) => (
  <LoadShell label={label} compact={compact}>
    <article className="paper-load-card" aria-hidden="true">
      <PaperFoilRule />
      <div className="paper-load-card__body">
        <PaperBone className="paper-load-monogram" round />
        <PaperBone className="paper-load-kicker" />
        <PaperBone className="paper-load-title" />
        <PaperBone className="paper-load-sub" />
        <PaperFoilRule className="paper-load-card__rule" />
        <div className="paper-load-pair">
          <PaperBone className="paper-load-tile" />
          <PaperBone className="paper-load-tile" />
        </div>
      </div>
      <PaperFoilRule />
    </article>
  </LoadShell>
);

export const LandingPageSkeleton: React.FC<{ label?: string }> = ({
  label = 'Opening Invitations…',
}) => (
  <LoadShell label={label}>
    <div className="paper-load-landing" aria-hidden="true">
      <div className="paper-load-landing__nav">
        <PaperBone className="paper-load-wordmark" />
        <PaperBone className="paper-load-nav-pill" />
      </div>
      <div className="paper-load-landing__hero">
        <div className="paper-load-landing__copy">
          <PaperBone className="paper-load-kicker" />
          <PaperBone className="paper-load-hero-line" />
          <PaperBone className="paper-load-hero-line paper-load-hero-line--short" />
          <PaperBone className="paper-load-body-line" />
          <PaperBone className="paper-load-body-line paper-load-body-line--short" />
          <div className="paper-load-cta-row">
            <PaperBone className="paper-load-cta" />
            <PaperBone className="paper-load-cta paper-load-cta--ghost" />
          </div>
        </div>
        <article className="paper-load-card paper-load-card--phone">
          <PaperFoilRule />
          <div className="paper-load-card__body">
            <PaperBone className="paper-load-monogram" round />
            <PaperBone className="paper-load-title" />
            <PaperBone className="paper-load-sub" />
          </div>
          <PaperFoilRule />
        </article>
      </div>
    </div>
  </LoadShell>
);

export const CustomizeStudioSkeleton: React.FC<{ label?: string }> = ({
  label = 'Preparing your customize studio…',
}) => (
  <LoadShell label={label}>
    <div className="paper-load-customize" aria-hidden="true">
      <header className="paper-load-customize__bar">
        <PaperBone className="paper-load-wordmark" />
        <PaperBone className="paper-load-step" />
      </header>
      <div className="paper-load-customize__grid">
        <section className="paper-load-panel">
          <p className="paper-load-eyebrow">Step 05 · Live Studio Preview</p>
          <h1 className="paper-load-heading">Customize</h1>
          <PaperFoilRule className="paper-load-heading-rule" />
          <div className="paper-load-tabs">
            {['Words', 'Colors', 'Type', 'Sections', 'Photo'].map((tab) => (
              <span key={tab} className="paper-load-tab">
                {tab}
              </span>
            ))}
          </div>
          <PaperBone className="paper-load-field" />
          <PaperBone className="paper-load-field" />
          <PaperBone className="paper-load-field paper-load-field--short" />
          <PaperBone className="paper-load-area" />
        </section>
        <article className="paper-load-card paper-load-card--preview">
          <PaperFoilRule />
          <div className="paper-load-card__body">
            <PaperBone className="paper-load-monogram" round />
            <PaperBone className="paper-load-kicker" />
            <PaperBone className="paper-load-title" />
            <PaperBone className="paper-load-sub" />
            <PaperFoilRule className="paper-load-card__rule" />
            <div className="paper-load-pair">
              <PaperBone className="paper-load-tile" />
              <PaperBone className="paper-load-tile" />
            </div>
          </div>
          <PaperFoilRule />
        </article>
      </div>
    </div>
  </LoadShell>
);

export const StudioPageSkeleton: React.FC<{ label?: string }> = ({
  label = 'Opening Invitation Studio…',
}) => (
  <LoadShell label={label}>
    <div className="paper-load-studio" aria-hidden="true">
      <header className="paper-load-customize__bar">
        <PaperBone className="paper-load-wordmark" />
        <PaperBone className="paper-load-nav-pill" />
      </header>
      <div className="paper-load-studio__tabs">
        <PaperBone className="paper-load-tab-bone" />
        <PaperBone className="paper-load-tab-bone" />
        <PaperBone className="paper-load-tab-bone" />
      </div>
      <div className="paper-load-studio__grid">
        <section className="paper-load-panel">
          <PaperBone className="paper-load-title" />
          <PaperBone className="paper-load-field" />
          <PaperBone className="paper-load-field" />
          <PaperBone className="paper-load-area" />
        </section>
        <article className="paper-load-card paper-load-card--preview">
          <PaperFoilRule />
          <div className="paper-load-card__body">
            <PaperBone className="paper-load-monogram" round />
            <PaperBone className="paper-load-title" />
            <PaperBone className="paper-load-sub" />
          </div>
          <PaperFoilRule />
        </article>
      </div>
    </div>
  </LoadShell>
);

export const AdminPageSkeleton: React.FC<{ label?: string }> = ({
  label = 'Loading admin console…',
}) => (
  <LoadShell label={label}>
    <div className="paper-load-admin" aria-hidden="true">
      <header className="paper-load-customize__bar">
        <PaperBone className="paper-load-wordmark" />
        <div className="paper-load-studio__tabs">
          <PaperBone className="paper-load-tab-bone" />
          <PaperBone className="paper-load-tab-bone" />
        </div>
      </header>
      <div className="paper-load-table">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="paper-load-table__row">
            <PaperBone className="paper-load-table__cell" />
            <PaperBone className="paper-load-table__cell" />
            <PaperBone className="paper-load-table__cell paper-load-table__cell--short" />
          </div>
        ))}
      </div>
    </div>
  </LoadShell>
);

export const PaperPageSkeleton: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <LoadShell label={label}>
    <article className="paper-load-card" aria-hidden="true">
      <PaperFoilRule />
      <div className="paper-load-card__body">
        <PaperBone className="paper-load-title" />
        <PaperBone className="paper-load-body-line" />
        <PaperBone className="paper-load-body-line paper-load-body-line--short" />
        <PaperBone className="paper-load-area" />
      </div>
      <PaperFoilRule />
    </article>
  </LoadShell>
);

export const AuthModalSkeleton: React.FC = () => (
  <div className="paper-load-auth" role="status" aria-live="polite" aria-busy="true" aria-label="Opening sign in">
    <div className="paper-load-auth__card" aria-hidden="true">
      <PaperFoilRule />
      <div className="paper-load-card__body">
        <PaperBone className="paper-load-title" />
        <PaperBone className="paper-load-field" />
        <PaperBone className="paper-load-field" />
        <PaperBone className="paper-load-cta" />
      </div>
    </div>
  </div>
);

export const InlinePaperLoader: React.FC<{ label: string }> = ({ label }) => (
  <span className="paper-inline-load" role="status" aria-live="polite">
    <PaperBusyMark />
    <span>{label}</span>
  </span>
);

export const QrPaperPlaceholder: React.FC = () => (
  <div className="paper-qr-placeholder" role="status" aria-label="Preparing QR code">
    <PaperBone className="paper-qr-placeholder__bone" />
  </div>
);

export function routeLoadingFallback(pathname: string): React.ReactNode {
  if (pathname === '/create') return <CustomizeStudioSkeleton />;
  if (pathname === '/dashboard') return <StudioPageSkeleton />;
  if (pathname === '/admin') return <AdminPageSkeleton />;
  if (pathname === '/' || pathname === '') return <LandingPageSkeleton />;
  if (['/terms', '/privacy', '/cookies', '/legal'].includes(pathname)) {
    return <PaperPageSkeleton label="Loading page…" />;
  }
  return <GuestCardSkeleton />;
}
