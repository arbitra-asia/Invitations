import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from '../firebase';
import { AppNotice } from './AppNotice';
import { userFacingError } from '../utils/userFacingError';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offerSignIn, setOfferSignIn] = useState(false);
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setMode('signin');
    setError('');
    setOfferSignIn(false);
    setInfo('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
      onClose();
    } catch (err) {
      setOfferSignIn(false);
      setError(userFacingError(err, 'Google sign-in did not complete. Try again.'));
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
        setInfo(`Account created. We sent a verification link to ${cred.user.email}. Open it before you publish, and check spam if it is not in the inbox.`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setInfo(`This email is not verified yet. We sent another link to ${cred.user.email}. Open it, then sign in again. Check spam if it is not in the inbox.`);
        } else {
          onSuccess();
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
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 relative shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute top-4 right-4 w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <img
            src="/assets/aistudio/arbitra_9869167d.png"
            alt="Arbitra Prism"
            className="w-9 h-9 object-contain"
          />
          <div>
            <h2 className="text-lg font-semibold text-[#0F2B5B]">
              {mode === 'signin' ? 'Sign in' : 'Create an account'}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'signin' ? 'For an account you already have' : 'Then check your email, including spam'}
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
              setOfferSignIn(false);
              setInfo('');
            }}
            className={`min-h-[40px] rounded-full text-sm font-semibold cursor-pointer transition-colors ${
              mode === 'signin' ? 'bg-white text-[#0F2B5B] shadow-sm' : 'text-slate-500'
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
            className={`min-h-[40px] rounded-full text-sm font-semibold cursor-pointer transition-colors ${
              mode === 'register' ? 'bg-white text-[#0F2B5B] shadow-sm' : 'text-slate-500'
            }`}
          >
            Create account
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#0F2B5B] text-white text-sm font-semibold hover:bg-[#173A78] transition-colors cursor-pointer disabled:opacity-50"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          <span>or Email &amp; Password</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="host@example.com"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2B5B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2B5B]"
            />
          </div>

          {error && (
            <AppNotice
              title={offerSignIn ? 'This email already has an account' : mode === 'register' ? "Couldn't create the account" : "Couldn't sign in"}
              message={error}
              actionLabel={offerSignIn ? 'Sign in' : 'OK'}
              onClose={() => {
                if (offerSignIn) setMode('signin');
                setOfferSignIn(false);
                setError('');
              }}
            />
          )}
          {info && (
            <AppNotice
              title="Check your email"
              message={info}
              actionLabel="Got it"
              onClose={() => {
                setInfo('');
                onClose();
              }}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            {mode === 'signin' ? 'Sign in with email' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
};
