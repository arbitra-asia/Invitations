import { useEffect, useState } from 'react';

export interface CardMotion {
  rotateX: number;
  rotateY: number;
  reducedMotion: boolean;
}

/**
 * Shallow card tilt from pointer. Orientation reserved for later;
 * respects prefers-reduced-motion.
 */
export function useCardMotionInput(enabled = true): CardMotion {
  const [motion, setMotion] = useState<CardMotion>({ rotateX: 0, rotateY: 0, reducedMotion: false });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyReduced = () => {
      if (mq.matches || !enabled) {
        setMotion({ rotateX: 0, rotateY: 0, reducedMotion: true });
        return true;
      }
      return false;
    };
    if (applyReduced()) {
      const onChange = () => applyReduced();
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }

    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setMotion({
        rotateX: Math.max(-2.2, Math.min(2.2, -y * 2.2)),
        rotateY: Math.max(-2.8, Math.min(2.8, x * 2.8)),
        reducedMotion: false,
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const onChange = () => {
      if (mq.matches) setMotion({ rotateX: 0, rotateY: 0, reducedMotion: true });
    };
    mq.addEventListener?.('change', onChange);
    return () => {
      window.removeEventListener('pointermove', onMove);
      mq.removeEventListener?.('change', onChange);
    };
  }, [enabled]);

  return motion;
}
