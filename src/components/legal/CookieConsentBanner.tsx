import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';

export const COOKIE_CONSENT_STORAGE_KEY = 'arbitra-cookie-consent';
export const OPEN_COOKIE_PREFS_EVENT = 'arbitra-open-cookie-prefs';

export interface CookieConsentState {
  version: 1;
  essential: true;
  functional: boolean;
  updatedAt: string;
}

export function readCookieConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (parsed && parsed.version === 1 && typeof parsed.functional === 'boolean') {
      return {
        version: 1,
        essential: true,
        functional: parsed.functional,
        updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(functional: boolean): CookieConsentState {
  const state: CookieConsentState = {
    version: 1,
    essential: true,
    functional,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore storage quota failures */
  }
  return state;
}

export function openCookiePreferencesDialog(): void {
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_PREFS_EVENT));
}

interface CookieConsentBannerProps {
  isGuestInvitationRoute: boolean;
  onNavigate: (path: string) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  isGuestInvitationRoute,
  onNavigate,
}) => {
  const [consent, setConsent] = useState<CookieConsentState | null>(() => readCookieConsent());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setDrawerOpen(true);
    window.addEventListener(OPEN_COOKIE_PREFS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_PREFS_EVENT, onOpen);
  }, []);

  const showInitialPrompt = !consent && !isGuestInvitationRoute;
  if (!showInitialPrompt && !drawerOpen) return null;

  const choose = (functional: boolean) => {
    const next = saveCookieConsent(functional);
    setConsent(next);
    setDrawerOpen(false);
  };

  if (drawerOpen) {
    return (
      <div
        className="fixed inset-0 z-[95] bg-[#1C1826]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 no-print"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-prefs-title"
        onClick={() => setDrawerOpen(false)}
      >
        <div
          className="w-full max-w-lg rounded-2xl border border-black/10 bg-white p-6 shadow-2xl space-y-4 text-[#1C1826]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Cookie className="w-5 h-5 text-[#8C54A3] shrink-0" />
              <h2 id="cookie-prefs-title" className="font-arbitra-display text-2xl font-semibold">
                Cookie &amp; Storage Preferences
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close cookie preferences"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A5468] hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[#5A5468] leading-relaxed">
            Arbitra uses strictly necessary browser storage for sign-in sessions, security verification, and saving your invitation drafts on your device. We never use advertising or cross-site tracking cookies.
          </p>

          <div className="divide-y divide-black/10 border border-black/10 rounded-xl overflow-hidden text-xs sm:text-sm">
            <div className="p-3.5 flex items-start justify-between gap-3 bg-[#FAF8FC]">
              <div>
                <p className="font-semibold text-[#1C1826]">Strictly Necessary Storage</p>
                <p className="mt-0.5 text-xs text-[#5A5468]">
                  Firebase Auth tokens, App Check anti-spam protection, local draft recovery, and consent choice.
                </p>
              </div>
              <span className="font-semibold text-emerald-700 whitespace-nowrap shrink-0">Always active</span>
            </div>
            <div className="p-3.5 flex items-start justify-between gap-3 bg-white">
              <div>
                <p className="font-semibold text-[#1C1826]">Functional &amp; Embedded Map Preferences</p>
                <p className="mt-0.5 text-xs text-[#5A5468]">
                  Theme preference (light/dark) and interactive Google Maps venue search integration.
                </p>
              </div>
              <span className="font-medium text-[#5A5468] whitespace-nowrap shrink-0">
                {consent ? (consent.functional ? 'Enabled' : 'Essential only') : 'Not set'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onNavigate('/cookies');
              }}
              className="text-xs font-semibold text-[#8C54A3] underline underline-offset-4 cursor-pointer"
            >
              Read full Cookie Policy
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => choose(false)}
                className="min-h-[40px] rounded-lg border border-black/15 px-3.5 text-xs font-semibold text-[#1C1826] hover:bg-black/5 cursor-pointer whitespace-nowrap"
              >
                Essential only
              </button>
              <button
                type="button"
                onClick={() => choose(true)}
                className="landing-btn-primary min-h-[40px] px-4 py-2 text-xs inline-flex cursor-pointer whitespace-nowrap"
              >
                Accept all
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Cookie and storage notice"
      className="fixed bottom-3 right-3 left-3 sm:left-auto sm:max-w-md z-50 rounded-2xl border border-black/12 bg-white/95 backdrop-blur-md p-3.5 sm:p-4 shadow-[0_14px_38px_-14px_rgba(28,24,38,0.28)] text-[#1C1826] no-print"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[#8C54A3] mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs leading-relaxed text-[#5A5468]">
            We use essential storage for sign-in, anti-spam protection, and offline draft saving, plus optional preferences and venue maps. No ad tracking.{' '}
            <button
              type="button"
              onClick={() => onNavigate('/cookies')}
              className="font-semibold text-[#1C1826] underline underline-offset-2 cursor-pointer"
            >
              Cookie Policy
            </button>
            {' · '}
            <button
              type="button"
              onClick={() => onNavigate('/privacy')}
              className="font-semibold text-[#1C1826] underline underline-offset-2 cursor-pointer"
            >
              Privacy
            </button>
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-2.5 py-1.5 text-[11px] font-medium text-[#5A5468] hover:text-[#1C1826] cursor-pointer whitespace-nowrap"
            >
              Manage
            </button>
            <button
              type="button"
              onClick={() => choose(false)}
              className="rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold text-[#1C1826] hover:bg-black/5 cursor-pointer whitespace-nowrap"
            >
              Essential only
            </button>
            <button
              type="button"
              onClick={() => choose(true)}
              className="rounded-lg bg-[#1C1826] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F293F] cursor-pointer whitespace-nowrap"
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
