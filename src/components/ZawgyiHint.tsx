import React from 'react';
import { isLikelyZawgyi } from '../utils/myanmarText';

/** Warn hosts when pasted Myanmar text looks like legacy Zawgyi encoding. */
export function ZawgyiHint({ value }: { value: string }) {
  if (!isLikelyZawgyi(value)) return null;
  return (
    <p className="mt-1.5 text-xs text-amber-800" role="status" aria-live="polite">
      This looks like Zawgyi encoding. Convert to Unicode (Pyidaungsu / Noto) so guests on modern phones can read it.
    </p>
  );
}
