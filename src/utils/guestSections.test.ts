import { describe, expect, it } from 'vitest';
import { DEFAULT_VISIBLE_SECTIONS } from './plans';

describe('guest section defaults (Step 2)', () => {
  it('keeps FAQ and travel off by default', () => {
    expect(DEFAULT_VISIBLE_SECTIONS.faq).toBe(false);
    expect(DEFAULT_VISIBLE_SECTIONS.travelInfo).toBe(false);
  });

  it('keeps countdown, gallery, gifts, wishing well, and attire toggles available', () => {
    expect(DEFAULT_VISIBLE_SECTIONS.countdown).toBe(true);
    expect(DEFAULT_VISIBLE_SECTIONS.gallery).toBe(true);
    expect(DEFAULT_VISIBLE_SECTIONS.gifts).toBe(true);
    expect(DEFAULT_VISIBLE_SECTIONS.wishingWell).toBe(true);
    expect(DEFAULT_VISIBLE_SECTIONS.dressCode).toBe(true);
  });
});
