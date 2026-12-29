import { describe, expect, it } from 'vitest';
import { POEMS, POET_CLASSES } from '../../data/poems';
import type { PoemStat } from '../../types/models';
import { getMaxKaraCount, sanitizeKaraCount, selectGamePoems } from '../deckBuilder';

describe('deckBuilder & poems master integrity', () => {
  it('validates 100 poems master data and English poetClass slugs', () => {
    expect(POEMS).toHaveLength(100);
    const ids = new Set(POEMS.map((p) => p.id));
    expect(ids.size).toBe(100);

    for (const poem of POEMS) {
      expect(POET_CLASSES).toContain(poem.poetClass);
      expect(poem.kamiRead.length).toBeGreaterThanOrEqual(poem.kimarijiLen);
    }

    // Verify canonical Hyakunin Isshu kimariji length counts: 7 / 42 / 37 / 6 / 2 / 6
    const counts = [1, 2, 3, 4, 5, 6].map(
      (len) => POEMS.filter((p) => p.kimarijiLen === len).length,
    );
    expect(counts).toEqual([7, 42, 37, 6, 2, 6]);
  });

  it('clamps karaCount so cardCount + karaCount never exceeds 100', () => {
    expect(getMaxKaraCount(100)).toBe(0);
    expect(getMaxKaraCount(50)).toBe(50);
    expect(getMaxKaraCount(30)).toBe(50);
    expect(sanitizeKaraCount(100, 50)).toBe(0);
    expect(sanitizeKaraCount(50, 50)).toBe(50);
    expect(sanitizeKaraCount(20, 30)).toBe(30);
  });

  it('builds valid non-overlapping field and kara decks across all setModes', () => {
    let seed = 42;
    const deterministicRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Competitive standard: 50 field + 50 kara = 100 reading deck
    const compDeck = selectGamePoems(
      POEMS,
      { cardCount: 50, karaCount: 50, setMode: 'random', goshikiColor: 'blue' },
      {},
      deterministicRng,
    );
    expect(compDeck.fieldPoems).toHaveLength(50);
    expect(compDeck.readingDeck).toHaveLength(100);
    expect(new Set(compDeck.readingDeck.map((p) => p.id)).size).toBe(100);

    // Featured set with 5 cards should pick only hasArt poems (8 available)
    const featuredDeck = selectGamePoems(
      POEMS,
      { cardCount: 5, karaCount: 0, setMode: 'featured', goshikiColor: 'blue' },
      {},
      deterministicRng,
    );
    expect(featuredDeck.fieldPoems).toHaveLength(5);
    expect(featuredDeck.fieldPoems.every((p) => p.hasArt)).toBe(true);

    // Goshiki pink set with 20 cards should select all 20 pink poems
    const goshikiDeck = selectGamePoems(
      POEMS,
      { cardCount: 20, karaCount: 5, setMode: 'goshiki', goshikiColor: 'pink' },
      {},
      deterministicRng,
    );
    expect(goshikiDeck.fieldPoems).toHaveLength(20);
    expect(goshikiDeck.fieldPoems.every((p) => p.color === 'pink')).toBe(true);
    expect(goshikiDeck.readingDeck).toHaveLength(25);

    // Weak set prioritizes poems with low accuracy and high otetsuki
    const perPoem: Record<number, PoemStat> = {
      1: { seen: 5, taken: 0, otetsuki: 3, totalMs: 0, fastestMs: null },
      2: { seen: 5, taken: 1, otetsuki: 2, totalMs: 1200, fastestMs: 1200 },
      3: { seen: 5, taken: 5, otetsuki: 0, totalMs: 2000, fastestMs: 350 },
    };
    const weakDeck = selectGamePoems(
      POEMS,
      { cardCount: 5, karaCount: 0, setMode: 'weak', goshikiColor: 'blue' },
      perPoem,
      deterministicRng,
    );
    const weakFieldIds = weakDeck.fieldPoems.map((p) => p.id);
    expect(weakFieldIds).toContain(1);
    expect(weakFieldIds).toContain(2);
    expect(weakFieldIds).not.toContain(3);
  });
});
