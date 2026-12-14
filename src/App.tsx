import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, signOut, testConnection } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { CoupleStudio } from './components/dashboard/CoupleStudio';
import { AdminConsole } from './components/admin/AdminConsole';
import { GuestInvitationView } from './components/invitations/GuestInvitationView';
import { DraftStudio } from './components/draft/DraftStudio';

function parseLocation(): { pathname: string; guestCode: string; invId: string; designOverride: string } {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  return {
    pathname,
    guestCode: params.get('g') || '',
    invId: params.get('inv') || '',
    designOverride: params.get('design') || '',
  };
}

export default function App() {
  const [route, setRoute] = useState(parseLocation);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    testConnection();
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && u.emailVerified) {
        if (u.email === ADMIN_EMAIL) {
          setIsAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', u.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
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

  const { pathname, guestCode, invId, designOverride } = route;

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
    content = (
      <DraftStudio
        user={user}
        onNavigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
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
            <p className="text-sm text-slate-600">Use your provisioned Google or Email account to customize your invitation and view RSVPs.</p>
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
  } else {
    const slug = pathname.replace(/^\//, '').split('/')[0];
    content = (
      <GuestInvitationView
        slug={slug}
        guestCode={guestCode}
        previewDesignId={designOverride || undefined}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  return (
    <ErrorBoundary>
      {content}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          if (pathname === '/') {
            const current = auth.currentUser;
            if (current?.email === ADMIN_EMAIL) {
              navigate('/admin');
            } else {
              navigate('/dashboard');
            }
          }
        }}
      />
    </ErrorBoundary>
  );
}
