import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from '../firebase';
import { userFacingError } from '../utils/userFacingError';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { InlinePaperLoader } from './loading/PaperLoading';

const IN_APP_UA = /FBAN|FBAV|FB_IAB|Messenger|Viber|Telegram|Line\/|Instagram|MicroMessenger|\bwv\b/i;

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
  onNavigate?: (path: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, onNavigate }) => {
  const [mode, setMode] = useState<'signin' | 'register' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offerSignIn, setOfferSignIn] = useState(false);
  const [info, setInfo] = useState('');
  const trapRef = useFocusTrap(isOpen);
  const reduceMotion = usePrefersReducedMotion();
  const [awaitingVerify, setAwaitingVerify] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isInAppBrowser = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return IN_APP_UA.test(navigator.userAgent || '');
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const current = auth.currentUser;
    setMode('signin');
    setError('');
    setOfferSignIn(false);
    setPassword('');
    if (current && !current.emailVerified) {
      setAwaitingVerify(true);
      setInfo(
        `Signed in as ${current.email || 'your account'}, waiting for email verification. Open the link in your inbox, then tap below.`
      );
    } else {
      setAwaitingVerify(false);
      setInfo('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    setInfo('');
    setAwaitingVerify(false);
    try {
      await signInWithPopup(auth, googleProvider);
      await onSuccess();
      onClose();
    } catch (err) {
      setOfferSignIn(false);
      const rawCode =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawCode === 'auth/popup-blocked') {
        setError('Google sign-in pop-up was blocked by the browser. Allow pop-ups for this site or use Email & Password below.');
      } else if (rawCode === 'auth/operation-not-supported-in-this-environment' || /disallowed_useragent/i.test(rawMsg)) {
        setError('Google sign-in is blocked inside this in-app browser. Copy the link to open in Chrome/Safari or use Email & Password.');
      } else {
        setError(userFacingError(err, 'Google sign-in did not complete. Try again or use Email & Password below.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    const current = auth.currentUser;
    if (!current) {
      setAwaitingVerify(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      await current.reload();
      if (auth.currentUser?.emailVerified) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        setAwaitingVerify(false);
        setInfo('');
        await onSuccess();
        onClose();
      } else {
        setInfo(`Still waiting on verification for ${current.email}. Open the link in your inbox (or spam), then tap check again.`);
      }
    } catch (err) {
      setError(userFacingError(err, 'Could not check verification right now.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const current = auth.currentUser;
    if (!current) return;
    setLoading(true);
    setError('');
    try {
      await sendEmailVerification(current);
      setInfo(`Verification email sent to ${current.email}.`);
    } catch (err) {
      setError(userFacingError(err, 'Please wait a moment before resending.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLoading(true);
    setError('');
    try {
      await signOut(auth);
      setAwaitingVerify(false);
      setInfo('');
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter your email address.');
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    setOfferSignIn(false);
    try {
      await sendPasswordResetEmail(auth, trimmed);
      setInfo(
        `If ${trimmed} has an email-and-password account, we sent a reset link. Check inbox and spam, then sign in with the new password.`
      );
    } catch (err) {
      const rawCode =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
      // Don't reveal whether the address exists.
      if (rawCode === 'auth/user-not-found') {
        setInfo(
          `If ${trimmed} has an email-and-password account, we sent a reset link. Check inbox and spam, then sign in with the new password.`
        );
      } else {
        setError(userFacingError(err, 'Could not send a reset email right now. Try again in a moment.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOfferSignIn(false);
    setInfo('');
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setAwaitingVerify(true);
        setInfo(`Account created. We sent a verification link to ${cred.user.email}. Open it, then tap below to continue.`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => undefined);
          setAwaitingVerify(true);
          setInfo(`This email is not verified yet. Check ${cred.user.email} for the verification link, then tap below to continue.`);
        } else {
          await onSuccess();
          onClose();
        }
      }
    } catch (err) {
      const message = userFacingError(err, mode === 'register' ? 'Could not create the account.' : 'Could not sign in.');
      setOfferSignIn(mode === 'register' && message.includes('Sign in instead'));
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[90] bg-[#1C1826]/65 flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] ${
        reduceMotion ? '' : 'backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
      onClick={() => !loading && onClose()}
    >
      <div
        ref={trapRef}
        className="w-full max-w-md bg-white rounded-2xl border border-black/10 p-6 sm:p-8 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close sign in"
          className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] sm:top-4 w-10 h-10 rounded-lg flex items-center justify-center text-[#5A5468] hover:bg-black/5 hover:text-[#1C1826] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-8">
          <img
            src="/assets/aistudio/arbitra-mark.png"
            alt="Arbitra"
            className="w-9 h-9 rounded-lg object-cover"
          />
          <div>
            <h2 id="auth-modal-heading" className="font-arbitra-display text-2xl font-semibold text-[#1C1826] leading-tight">
              {mode === 'reset' ? 'Reset your password' : mode === 'signin' ? 'Sign in to Arbitra' : 'Create your account'}
            </h2>
            <p className="text-xs text-[#5A5468]">
              {mode === 'reset'
                ? 'We will email a link so you can choose a new password'
                : mode === 'signin'
                  ? 'Manage your invitations, guest lists, and RSVPs'
                  : 'Verify your email after signing up'}
            </p>
          </div>
        </div>

        {mode !== 'reset' && (
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#FAF8FC] border border-black/8 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
              setOfferSignIn(false);
              setInfo('');
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              mode === 'signin' ? 'bg-white text-[#1C1826] shadow-sm' : 'text-[#5A5468] hover:text-[#1C1826]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setOfferSignIn(false);
              setInfo('');
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              mode === 'register' ? 'bg-white text-[#1C1826] shadow-sm' : 'text-[#5A5468] hover:text-[#1C1826]'
            }`}
          >
            Create account
          </button>
        </div>
        )}

        {isInAppBrowser && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-950 space-y-2">
            <div className="flex items-start gap-2">
              <ExternalLink className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <p className="leading-relaxed">
                You are inside an in-app browser where Google sign-in is blocked. Use <strong>Email &amp; Password</strong> below, or open this link in Chrome or Safari.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                setCopiedUrl(true);
                window.setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'Link copied — open in Chrome or Safari' : 'Copy link to open in browser'}</span>
            </button>
          </div>
        )}

        {!isInAppBrowser && mode !== 'reset' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1C1826] text-white text-sm font-semibold hover:bg-[#2F293F] transition-colors cursor-pointer disabled:opacity-50"
            >
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#5A5468]">
              <span className="h-px flex-1 bg-black/10" />
              <span>or Email &amp; Password</span>
              <span className="h-px flex-1 bg-black/10" />
            </div>
          </>
        )}

        <form onSubmit={mode === 'reset' ? handlePasswordReset : handleEmailAuth} className="space-y-3.5">
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#1C1826] mb-1">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="host@example.com"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-black/15 text-sm text-[#1C1826] focus:outline-none focus:border-[#8C54A3]"
            />
          </div>
          {mode !== 'reset' && (
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#1C1826]">
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError('');
                    setOfferSignIn(false);
                    setInfo('');
                    setPassword('');
                  }}
                  className="text-[11px] font-semibold text-[#8C54A3] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-black/15 text-sm text-[#1C1826] focus:outline-none focus:border-[#8C54A3]"
            />
          </div>
          )}

          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900 space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <p className="leading-relaxed">{error}</p>
              </div>
              {offerSignIn && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setOfferSignIn(false);
                    setError('');
                  }}
                  className="font-semibold text-[#8C54A3] underline underline-offset-2 cursor-pointer"
                >
                  Switch to Sign in
                </button>
              )}
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-[#8C54A3]/25 bg-[#FAF8FC] p-3.5 space-y-2.5 text-xs text-[#1C1826]">
              <p className="font-semibold text-[#8C54A3]">{mode === 'reset' ? 'Check your email' : 'Email verification'}</p>
              <p className="text-[#5A5468] leading-relaxed">{info}</p>
              {awaitingVerify && (
                <div className="space-y-2 pt-0.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCheckVerified}
                    className="landing-btn-primary w-full justify-center cursor-pointer disabled:opacity-50"
                  >
                    {loading ? <InlinePaperLoader label="Checking…" /> : "I've verified — continue"}
                  </button>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleResendVerification}
                      className="font-semibold text-[#8C54A3] hover:underline cursor-pointer"
                    >
                      Resend email
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSwitchAccount}
                      className="text-[#5A5468] hover:text-[#1C1826] cursor-pointer"
                    >
                      Use another account
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={
              isInAppBrowser
                ? 'w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1C1826] text-white text-sm font-semibold hover:bg-[#2F293F] transition-colors cursor-pointer disabled:opacity-50'
                : 'w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-black/15 bg-[#FAF8FC] text-[#1C1826] text-sm font-semibold hover:border-[#8C54A3]/45 transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            {loading ? (
              <InlinePaperLoader label="Please wait…" />
            ) : mode === 'reset' ? (
              'Send reset link'
            ) : mode === 'signin' ? (
              'Sign in with email'
            ) : (
              'Create account'
            )}
          </button>
          {mode === 'reset' && (
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setMode('signin');
                setError('');
                setInfo('');
                setOfferSignIn(false);
              }}
              className="w-full min-h-[40px] text-sm font-semibold text-[#5A5468] hover:text-[#1C1826] cursor-pointer"
            >
              Back to sign in
            </button>
          )}
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[#5A5468]">
          By signing in or creating an account, you agree to Arbitra&rsquo;s{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onNavigate) onNavigate('/terms');
              else window.location.assign('/terms');
            }}
            className="font-semibold text-[#1C1826] underline underline-offset-2 cursor-pointer"
          >
            Terms &amp; Conditions
          </button>
          ,{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onNavigate) onNavigate('/privacy');
              else window.location.assign('/privacy');
            }}
            className="font-semibold text-[#1C1826] underline underline-offset-2 cursor-pointer"
          >
            Privacy Policy
          </button>
          , and{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onNavigate) onNavigate('/cookies');
              else window.location.assign('/cookies');
            }}
            className="font-semibold text-[#1C1826] underline underline-offset-2 cursor-pointer"
          >
            Cookie Policy
          </button>
          .
        </p>
      </div>
    </div>
  );
};
