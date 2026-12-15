import { useCallback, useEffect, useRef, useState } from 'react';

/** Shared dismissible studio banner with optional auto-clear for info toasts. */
export function useStudioNotice() {
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'info' | 'error'>('info');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const showNotice = useCallback((next: string, nextTone: 'info' | 'error' = 'info', autoDismissMs?: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMessage(next);
    setTone(nextTone);
    if (nextTone === 'info' && next && autoDismissMs) {
      timerRef.current = window.setTimeout(() => {
        setMessage('');
        timerRef.current = null;
      }, autoDismissMs);
    }
  }, []);

  const clearNotice = useCallback(() => showNotice(''), [showNotice]);

  return { message, tone, showNotice, clearNotice };
}
