import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, sendEmailVerification, signOut, testConnection } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CookieConsentBanner } from './components/legal/CookieConsentBanner';
import { userFacingError } from './utils/userFacingError';

const LandingPage = lazy(() => import('./components/LandingPage').then((m) => ({ default: m.LandingPage })));
const CoupleStudio = lazy(() => import('./components/dashboard/CoupleStudio').then((m) => ({ default: m.CoupleStudio })));
const AdminConsole = lazy(() => import('./components/admin/AdminConsole').then((m) => ({ default: m.AdminConsole })));
const GuestInvitationView = lazy(() =>
  import('./components/invitations/GuestInvitationView').then((m) => ({ default: m.GuestInvitationView }))
);
const DraftStudio = lazy(() => import('./components/draft/DraftStudio').then((m) => ({ default: m.DraftStudio })));
const LegalPage = lazy(() => import('./components/legal/LegalPage').then((m) => ({ default: m.LegalPage })));
const AuthModal = lazy(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));

function parseLocation(): { pathname: string; guestCode: string; invId: string; designOverride: string; startNew: boolean } {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  return {
    pathname,
    guestCode: params.get('g') || '',
    invId: params.get('inv') || '',
    designOverride: params.get('design') || '',
    startNew: params.get('new') === '1',
  };
}

async function resolveAdminStatus(u: User | null): Promise<boolean> {
  if (!u || !u.emailVerified) return false;
  if (u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', u.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export default function App() {
  const [route, setRoute] = useState(parseLocation);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [, setAuthRevision] = useState(0);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    testConnection();
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setIsAdmin(await resolveAdminStatus(u));
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<{ user: User | null; isAdmin: boolean }> => {
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      setIsAdmin(false);
      return { user: null, isAdmin: false };
    }
    await current.reload();
    const refreshed = auth.currentUser;
    if (refreshed?.emailVerified) {
      await refreshed.getIdToken(true).catch(() => undefined);
    }
    const adminFlag = await resolveAdminStatus(refreshed);
    setUser(refreshed);
    setIsAdmin(adminFlag);
    setAuthRevision((n) => n + 1);
    return { user: refreshed, isAdmin: adminFlag };
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseLocation());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/');
  };

  const { pathname, guestCode, invId, designOverride, startNew } = route;

  let content: React.ReactNode;

  if (pathname === '/' || pathname === '') {
    content = (
      <LandingPage
        user={user}
        isAdmin={isAdmin}
        onOpenAuth={() => setAuthModalOpen(true)}
        onNavigate={navigate}
        onSignOut={handleSignOut}
      />
    );
  } else if (pathname === '/create') {
    content = !authReady ? (
      <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center text-sm text-slate-600">
        Checking session...
      </div>
    ) : (
      <DraftStudio
        user={user}
        isAdmin={isAdmin}
        startNew={startNew}
        onNavigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onRefreshAuth={refreshAuthUser}
      />
    );
  } else if (pathname.startsWith('/p/')) {
    const token = pathname.slice(3);
    content = (
      <GuestInvitationView
        previewToken={token}
        onNavigateHome={() => navigate('/')}
      />
    );
  } else if (pathname === '/dashboard') {
    if (!authReady) {
      content = (
        <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center text-sm text-slate-600">
          Checking session...
        </div>
      );
    } else if (!user) {
      content = (
        <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
            <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-10 h-10 mx-auto object-contain" />
            <h1 className="text-xl font-bold text-[#0F2B5B]">Sign In to Invitation Studio</h1>
            <p className="text-sm text-slate-600">Use your Google or Email account to manage your invitations and view RSVPs.</p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      );
    } else if (!user.emailVerified && !isAdmin) {
      content = (
        <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
            <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-10 h-10 mx-auto object-contain" />
            <h1 className="text-xl font-bold text-[#0F2B5B]">Verify your email address</h1>
            <p className="text-sm text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{user.email}</span>. Open the verification link in your inbox (check spam too) before opening your Studio.
            </p>
            {verifyNotice && <p className="text-xs text-[#0F2B5B]">{verifyNotice}</p>}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice('');
                  try {
                    const res = await refreshAuthUser();
                    if (!res.user?.emailVerified) {
                      setVerifyNotice('Not verified yet. Open the link in your email, then tap check again.');
                    }
                  } catch (err) {
                    setVerifyNotice(userFacingError(err, 'Could not refresh session.'));
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {verifyBusy ? 'Checking...' : "I've verified — check again"}
              </button>
              <button
                type="button"
                disabled={verifyBusy || !auth.currentUser}
                onClick={async () => {
                  if (!auth.currentUser) return;
                  setVerifyBusy(true);
                  setVerifyNotice('');
                  try {
                    await sendEmailVerification(auth.currentUser);
                    setVerifyNotice(`Verification link re-sent to ${auth.currentUser.email}.`);
                  } catch (err) {
                    setVerifyNotice(userFacingError(err, 'Could not resend verification email right now.'));
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="w-full min-h-[42px] px-5 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                Resend verification email
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full text-xs text-slate-500 hover:text-slate-800 pt-1 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      );
    } else {
      content = (
        <CoupleStudio
          user={user}
          isAdmin={isAdmin}
          initialInvitationId={invId || null}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      );
    }
  } else if (pathname === '/admin') {
    if (!authReady) {
      content = (
        <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center text-sm text-slate-600">
          Checking administrator session...
        </div>
      );
    } else if (!user || !isAdmin) {
      content = (
        <div className="min-h-screen bg-[#F7F8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
            <img src="/assets/aistudio/arbitra_9869167d.png" alt="Arbitra" className="w-10 h-10 mx-auto object-contain" />
            <h1 className="text-xl font-bold text-[#0F2B5B]">Admin Console Access</h1>
            <p className="text-sm text-slate-600">
              {user
                ? `Signed in as ${user.email}, which does not have Arbitra admin privileges.`
                : 'Sign in with your Arbitra administrator account to provision invitations and manage orders.'}
            </p>
            <div className="flex justify-center gap-3">
              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Back Home
              </button>
            </div>
          </div>
        </div>
      );
    } else {
      content = (
        <AdminConsole
          user={user}
          onNavigate={navigate}
          onEditInvitation={(id) => navigate(`/dashboard?inv=${id}`)}
          onSignOut={handleSignOut}
        />
      );
    }
  } else if (pathname === '/terms') {
    content = <LegalPage initialTab="terms" onNavigate={navigate} />;
  } else if (pathname === '/privacy') {
    content = <LegalPage initialTab="privacy" onNavigate={navigate} />;
  } else if (pathname === '/cookies') {
    content = <LegalPage initialTab="cookies" onNavigate={navigate} />;
  } else if (pathname === '/legal') {
    content = <LegalPage initialTab="compliance" onNavigate={navigate} />;
  } else {
    const cleanPath = pathname.replace(/^\//, '');
    const isSingleSegmentSlug = cleanPath.length > 0 && !cleanPath.includes('/');
    content = (
      <GuestInvitationView
        slug={isSingleSegmentSlug ? cleanPath : undefined}
        guestCode={guestCode}
        previewDesignId={designOverride || undefined}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  const isGuestInvitationRoute =
    pathname.startsWith('/p/') ||
    !['/', '/create', '/dashboard', '/admin', '/terms', '/privacy', '/cookies', '/legal'].includes(pathname);

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FAF8FC] flex items-center justify-center text-sm text-[#5A5468]">
            Loading…
          </div>
        }
      >
        {content}
      </Suspense>
      <CookieConsentBanner isGuestInvitationRoute={isGuestInvitationRoute} onNavigate={navigate} />
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onNavigate={navigate}
            onSuccess={async () => {
              const { isAdmin: adminNow } = await refreshAuthUser();
              if (pathname === '/') {
                navigate(adminNow ? '/admin' : '/dashboard');
              }
            }}
          />
        </Suspense>
      )}
    </ErrorBoundary>
  );
}
