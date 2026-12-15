import React from 'react';
import { ArrowLeft, Cookie, FileText, Lock, Scale } from 'lucide-react';
import { POST_EVENT_RETENTION_DAYS } from '../../utils/retention';
import { openCookiePreferencesDialog } from './CookieConsentBanner';

export type LegalTab = 'terms' | 'privacy' | 'cookies' | 'compliance';

interface LegalPageProps {
  initialTab: LegalTab;
  onNavigate: (path: string) => void;
}

const TABS: Array<{ id: LegalTab; path: string; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'terms', path: '/terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'privacy', path: '/privacy', label: 'Privacy Policy', icon: Lock },
  { id: 'cookies', path: '/cookies', label: 'Cookies & Storage', icon: Cookie },
  { id: 'compliance', path: '/legal', label: 'Acceptable Use & Compliance', icon: Scale },
];

const LAST_UPDATED = 'December 2026';

export const LegalPage: React.FC<LegalPageProps> = ({ initialTab, onNavigate }) => {
  return (
    <div className="landing-shell min-h-screen font-arbitra-body" data-theme="light">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-[#FAF8FC]/92 backdrop-blur-md">
        <div className="mx-auto max-w-5xl h-16 px-5 md:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 font-arbitra-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1826] cursor-pointer whitespace-nowrap shrink-0"
          >
            Invitations By Arbitra
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1826] hover:border-[#8C54A3]/45 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>

        <nav
          aria-label="Legal documents"
          className="mx-auto max-w-5xl px-5 md:px-8 flex items-center gap-1 overflow-x-auto border-t border-black/8"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = initialTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.path)}
                className={`inline-flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#8C54A3] text-[#1C1826]'
                    : 'border-transparent text-[#5A5468] hover:text-[#1C1826]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-5 md:px-8 py-12 md:py-16 space-y-10">
        <div className="border-b border-black/10 pb-8">
          <p className="font-arbitra-label text-[10px] text-[#8C54A3]">
            Arbitra Legal &amp; Compliance · Updated {LAST_UPDATED}
          </p>
          <h1 className="mt-2 font-arbitra-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1C1826]">
            {TABS.find((t) => t.id === initialTab)?.label}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5A5468] max-w-2xl leading-relaxed">
            Operated by Arbitra Studio (<span className="font-medium text-[#1C1826]">arbitra.asia</span>, Yangon, Myanmar). Inquiries, takedown notices, or privacy requests may be sent to{' '}
            <a href="mailto:arbitra.co@gmail.com" className="font-medium text-[#8C54A3] underline underline-offset-4">
              arbitra.co@gmail.com
            </a>
            .
          </p>
        </div>

        {initialTab === 'terms' && (
          <article className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[#363042]">
            <LegalSection number="01" title="Acceptance & Service Scope">
              <p>
                By accessing Invitations By Arbitra, saving a draft, creating an account, publishing an invitation, or submitting a guest RSVP or wish, you agree to be bound by these Terms &amp; Conditions, our Privacy Policy, and our Cookie &amp; Storage Policy. If you are acting on behalf of an organization or another host, you represent that you have authority to bind them to these terms.
              </p>
              <p>
                Arbitra provides digital stationery creation, bilingual Burmese/English invitation hosting, personalized guest link management, RSVP collection, optional Wishing Well moderation, and optional display of host-provided gifting information.
              </p>
            </LegalSection>

            <LegalSection number="02" title="Eligibility & Host Account Security">
              <p>
                You must be at least 18 years old (or the age of majority in your jurisdiction) to publish an invitation or establish a host account. Hosts must verify their email address before publishing live invitations or accessing Invitation Studio. You are responsible for safeguarding your login credentials and for all actions taken under your account.
              </p>
            </LegalSection>

            <LegalSection number="03" title="Post-Event 15–20 Day Link Retention & Removal">
              <p>
                Every published invitation remains live during event preparations and continues to stay accessible for{' '}
                <strong>{POST_EVENT_RETENTION_DAYS} days (within our 15–20 day post-event retention window)</strong> following the final scheduled event date on your invitation, unless extended by Arbitra administration or deleted earlier by you.
              </p>
              <p>
                <strong>Automatic Link Removal:</strong> Once the 15–20 day post-event window concludes, public access to your invitation URL is immediately disabled, the URL slug may be released for future bookings, and associated invitation data, RSVPs, guest rosters, wishes, and uploaded media are scheduled for permanent removal.
              </p>
              <p>
                <strong>Host Export Duty:</strong> You are solely responsible for exporting CSV guest lists, RSVP reports, wishes, and PDF keepsake files from Invitation Studio before the post-event retention window ends. Arbitra bears no liability for data unavailable after expiration or host-initiated deletion.
              </p>
            </LegalSection>

            <LegalSection number="04" title="Direct Gifting & Third-Party Payment Disclaimer">
              <p>
                Hosts may display their own KBZPay, WavePay, CB Pay, AYA Pay, or bank transfer QR codes and account numbers on their invitation card.{' '}
                <strong>
                  Arbitra is not a bank, payment service provider, e-money issuer, escrow agent, or financial intermediary.
                </strong>
              </p>
              <p>
                Arbitra does not receive, hold, verify, process, reverse, or take commission from monetary gifts sent by guests to hosts. Any gift transfer occurs strictly between the guest and the host through their chosen third-party payment provider. Hosts warrant that uploaded QR codes and account details accurately belong to them or their authorized beneficiary, and guests send transfers at their own discretion and risk.
              </p>
            </LegalSection>

            <LegalSection number="05" title="Plans, Add-On Requests & Refunds">
              <p>
                Drafting, customizing, and sharing a 7-day preview link are provided free of charge (0 MMK). Commercial tiers (Basic, Standard, Premium) and optional packs (Pre-Event Pack, Keepsake Pack) are priced transparently in Myanmar Kyat (MMK).
              </p>
              <p>
                Because digital invitations involve immediate reservation of custom URLs, design editions, and cloud hosting resources, fees paid for activated packages or delivered studio services are non-refundable once published live, except where required by applicable consumer protection law or in the event of a prolonged, verified platform outage solely caused by Arbitra.
              </p>
            </LegalSection>

            <LegalSection number="06" title="Intellectual Property & Content License">
              <p>
                All Arbitra trademarks, UI systems, codebase, stationery layouts, custom fonts integration, and Kanote ornamental SVG designs remain the intellectual property of Arbitra Studio. You may not copy, resell, reverse-engineer, scrape, or redistribute Arbitra templates outside your licensed event invitation.
              </p>
              <p>
                You retain ownership of photographs, names, stories, and custom details you upload. By uploading content, you grant Arbitra a limited, non-exclusive, worldwide, revocable license to store, compress, and display that content strictly to operate your preview and invitation until removal or expiry. You warrant that you hold all necessary copyright and privacy permissions for any uploaded portraits or third-party details.
              </p>
            </LegalSection>

            <LegalSection number="07" title="Third-Party Services (Firebase, Google Maps, Translation)">
              <p>
                Invitations By Arbitra utilizes Google Cloud / Firebase infrastructure and integrates Google Maps Platform for venue search and location mapping. Your use of map search and embedded location features is subject to the{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8C54A3] underline underline-offset-4"
                >
                  Google Maps/Google Earth Additional Terms of Service
                </a>{' '}
                and{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8C54A3] underline underline-offset-4"
                >
                  Google Privacy Policy
                </a>
                . Optional translation tools are assistive only; hosts must review all bilingual Burmese and English text prior to publishing.
              </p>
            </LegalSection>

            <LegalSection number="08" title="Moderation, Suspension & Anti-Fraud">
              <p>
                To protect guests from phishing, impersonation, or fraudulent gift QR manipulation, verified invitations undergo automated review triggers when core host names, dates, or payment QR assets are altered. Arbitra reserves the right to pause, restrict, or remove any invitation suspected of fraud, harassment, copyright infringement, or security abuse without prior liability.
              </p>
            </LegalSection>

            <LegalSection number="09" title="Disclaimer of Warranties & Limitation of Liability">
              <p>
                To the fullest extent permitted by applicable law, Invitations By Arbitra is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis without warranties of uninterrupted availability, telecom network stability, or compatibility with every device or messaging app preview scraper.
              </p>
              <p>
                In no event shall Arbitra, its founders, or service providers be liable for any indirect, incidental, consequential, punitive, or data-loss damages arising out of your use of the service or regional internet/telecommunications disruptions. Arbitra&rsquo;s total cumulative liability for any claim shall not exceed the total fees actually paid by you to Arbitra for the relevant invitation during the twelve (12) months preceding the claim.
              </p>
            </LegalSection>

            <LegalSection number="10" title="Indemnification, Governing Law & Disputes">
              <p>
                You agree to indemnify and hold Arbitra harmless against any claims, losses, regulatory fines, or damages arising from content you publish, guest personal data uploaded without authorization, gift QR disputes, or violation of these Terms.
              </p>
              <p>
                These Terms are governed by the applicable laws of the Republic of the Union of Myanmar—including the Electronic Transactions Law (2004, as amended), Consumer Protection Law (2019), and Copyright Law (2019)—without prejudice to mandatory statutory consumer or data-protection rights applicable in a user&rsquo;s jurisdiction. Before initiating formal action, parties agree to seek good-faith resolution by contacting{' '}
                <a href="mailto:arbitra.co@gmail.com" className="text-[#8C54A3] underline underline-offset-4">
                  arbitra.co@gmail.com
                </a>{' '}
                for at least 30 days.
              </p>
            </LegalSection>
          </article>
        )}

        {initialTab === 'privacy' && (
          <article className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[#363042]">
            <LegalSection number="01" title="Regulatory Scope & Privacy Principles">
              <p>
                This Privacy Policy explains how Invitations By Arbitra collects, uses, stores, and deletes personal data in accordance with Myanmar&rsquo;s Law Protecting the Privacy and Security of Citizens (2017), the Electronic Transactions Law (2004, as amended), and international privacy principles (including GDPR and ASEAN PDPA standards for overseas family members and guests).
              </p>
            </LegalSection>

            <LegalSection number="02" title="Data We Collect">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Host Account &amp; Order Data:</strong> Verified email address, authentication user ID (Firebase Auth), selected package tier, and MMK order/addon status records.
                </li>
                <li>
                  <strong>Invitation &amp; Event Details:</strong> Host/celebrant names, bilingual invitation text, event timestamps, venue coordinates/Google Maps links, optional photos (client-compressed WebP), and optional host-provided gift QR images.
                </li>
                <li>
                  <strong>Guest Roster &amp; RSVP Data:</strong> Guest names imported by the host, personalized access codes (<code>?g=</code>), seat counts, attendance choice, meal preferences, notes, and optional phone/Viber numbers (strictly optional if declining).
                </li>
                <li>
                  <strong>Wishing Well Messages:</strong> Names, relationships, and messages voluntarily submitted by guests for host moderation and display.
                </li>
                <li>
                  <strong>Security &amp; Funnel Signals:</strong> Google App Check verification tokens and minimal aggregate product events (<code>draft_started</code>, <code>preview_shared</code>, <code>claim_submitted</code>). We do not run third-party advertising networks or behavioral ad profiling.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="03" title="How We Protect Guest Privacy">
              <p>
                Unlike open directories, public listing of the full guest roster and table assignments is disabled across invitation pages. Individual personalized links (<code>?g=code</code>) only fetch that specific guest&rsquo;s greeting and party seat limit. Submitted RSVP phone numbers and notes are strictly restricted by Firestore security rules so only the authenticated, email-verified host (and authorized Arbitra administrators for support) can read them.
              </p>
            </LegalSection>

            <LegalSection number="04" title="Data Retention & 15–20 Day Post-Event Removal">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Device Drafts:</strong> Unclaimed drafts remain solely in your browser&rsquo;s local storage and IndexedDB until published or cleared via Reset.
                </li>
                <li>
                  <strong>Family Preview Links (<code>/p/...</code>):</strong> Automatically expire and become inaccessible <strong>7 days</strong> after creation.
                </li>
                <li>
                  <strong>Published Invitations &amp; Guest Data:</strong> Public links remain online through your event and for <strong>{POST_EVENT_RETENTION_DAYS} days after your final event date (15–20 day post-event window)</strong>. After expiration, public viewing is blocked immediately, RSVPs/wishes submissions close, and stored records are purged or released upon host or scheduled cleanup.
                </li>
                <li>
                  <strong>Accounting Records:</strong> Minimal commercial order logs may be kept only as necessary for tax, accounting, or fraud-prevention compliance.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="05" title="Service Providers & Cross-Border Hosting">
              <p>
                To serve fast, reliable digital cards worldwide, data is processed using Google Cloud / Firebase (Authentication, Cloud Firestore, Cloud Storage, App Check), Google Maps Platform (when searching or opening venue maps), and application hosting providers (Vercel / Google Cloud Run). Because wedding and celebration guests often attend from abroad, data may be processed on secure cloud servers outside Myanmar under standard contractual and encryption safeguards.
              </p>
            </LegalSection>

            <LegalSection number="06" title="Your Rights & Data Deletion Requests">
              <p>
                Hosts may edit, export (CSV / print keepsake), or permanently delete their entire invitation—including all RSVPs, guest rosters, wishes, and photos—at any time directly from Invitation Studio. Guests wishing to withdraw a wish or request correction or erasure of an RSVP may ask the host or email{' '}
                <a href="mailto:arbitra.co@gmail.com" className="text-[#8C54A3] underline underline-offset-4">
                  arbitra.co@gmail.com
                </a>{' '}
                with the invitation link slug.
              </p>
            </LegalSection>
          </article>
        )}

        {initialTab === 'cookies' && (
          <article className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[#363042]">
            <LegalSection number="01" title="How Arbitra Uses Cookies & Browser Storage">
              <p>
                We minimize browser cookies and prefer explicit, transparent local storage so your drafts stay fast even over intermittent mobile connections. We do <strong>not</strong> deploy third-party ad-tech cookies, retargeting pixels, or cross-site behavioral trackers.
              </p>
            </LegalSection>

            <LegalSection number="02" title="Categories of Storage Used">
              <div className="border border-black/10 rounded-xl overflow-hidden divide-y divide-black/10 bg-white">
                <div className="p-4 sm:p-5 space-y-1.5">
                  <p className="font-semibold text-[#1C1826]">1. Strictly Necessary (Authentication, Anti-Abuse &amp; Drafts)</p>
                  <p className="text-xs sm:text-sm text-[#5A5468]">
                    Stores Firebase Authentication session tokens, Google App Check anti-bot attestation, your unsubmitted draft card (<code>arbitra-draft-v1</code> &amp; IndexedDB photo blobs), and your consent choice (<code>arbitra-cookie-consent</code>). Disabling these in your browser will prevent signing in or saving drafts.
                  </p>
                </div>
                <div className="p-4 sm:p-5 space-y-1.5">
                  <p className="font-semibold text-[#1C1826]">2. Functional Preferences &amp; Embedded Venue Maps</p>
                  <p className="text-xs sm:text-sm text-[#5A5468]">
                    Stores your light/dark landing theme choice (<code>arbitra-invitations-landing-theme</code>) and supports Google Maps Platform interactive venue search inside the invitation builder. Google Maps may store technical map cookies governed by Google&rsquo;s Privacy &amp; Cookie Policies.
                  </p>
                </div>
              </div>
            </LegalSection>

            <LegalSection number="03" title="Managing Your Consent">
              <p>
                You can review or change your storage preferences at any time using the button below or via the Cookie Preferences link in the footer, as well as through your browser&rsquo;s site data settings.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={openCookiePreferencesDialog}
                  className="landing-btn-primary inline-flex cursor-pointer"
                >
                  <Cookie className="w-4 h-4" />
                  <span>Open Cookie Preferences</span>
                </button>
              </div>
            </LegalSection>
          </article>
        )}

        {initialTab === 'compliance' && (
          <article className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[#363042]">
            <LegalSection number="01" title="Acceptable Use Policy">
              <p>You agree not to use Invitations By Arbitra to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Upload forged identity details, impersonate real couples or organizations, or deceive guests.</li>
                <li>Replace genuine host payment QR codes with fraudulent or third-party scam wallets.</li>
                <li>Publish unlawful, defamatory, harassing, sexually explicit, or hate-inciting material, or upload unauthorized copyrighted photography.</li>
                <li>Automate bulk RSVP/wish spam, scrape public guest endpoints, probe security rules, or bypass rate/file-size limits.</li>
              </ul>
            </LegalSection>

            <LegalSection number="02" title="Anti-Spam, Anti-Fraud & Security Architecture">
              <p>
                Arbitra enforces server-verified timestamps, strict Firestore schema validation, email verification gates before publishing or moderation, file compression limits, and automated review flags (<code>needsReview</code>) whenever a verified card&rsquo;s key host names, event dates, or blessing QR codes change.
              </p>
            </LegalSection>

            <LegalSection number="03" title="Notice & Takedown / Reporting Abuse">
              <p>
                If you believe an invitation infringes your copyright, misuses your personal photograph, displays a fraudulent wallet QR code, or impersonates your celebration, please email{' '}
                <a href="mailto:arbitra.co@gmail.com" className="text-[#8C54A3] underline underline-offset-4">
                  arbitra.co@gmail.com
                </a>{' '}
                with the exact URL slug and supporting details. Verified safety or impersonation reports are acted upon promptly.
              </p>
            </LegalSection>

            <LegalSection number="04" title="System Lifecycle & Force Majeure">
              <p>
                In addition to our standard 15–20 day post-event link removal policy, Arbitra is not liable for delays, delivery failures, or downtime resulting from events beyond reasonable control, including regional telecommunications outages, national network restrictions, natural disasters, or upstream cloud infrastructure interruptions.
              </p>
            </LegalSection>
          </article>
        )}
      </main>
    </div>
  );
};

function LegalSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-black/8 pb-7 last:border-b-0">
      <div className="flex items-baseline gap-3">
        <span className="font-mono-tabular text-xs font-semibold text-[#8C54A3]">{number}.</span>
        <h2 className="font-arbitra-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1826]">
          {title}
        </h2>
      </div>
      <div className="space-y-3 pl-0 sm:pl-7">{children}</div>
    </section>
  );
}
