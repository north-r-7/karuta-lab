import { KARA_COUNTS } from '../data/poems';
import type {
  FieldCardCount,
  KaraCardCount,
  Poem,
  PoemStat,
  ProfileSettings,
} from '../types/models';

export type RandomFn = () => number;

export function shuffle<T>(items: readonly T[], rng: RandomFn = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getMaxKaraCount(cardCount: number): KaraCardCount {
  const limit = Math.min(50, Math.max(0, 100 - cardCount));
  let snapped: KaraCardCount = 0;
  for (const k of KARA_COUNTS) {
    if (k <= limit) snapped = k;
  }
  return snapped;
}

export function sanitizeKaraCount(
  cardCount: FieldCardCount,
  karaCount: number,
): KaraCardCount {
  const maxKara = getMaxKaraCount(cardCount);
  const target = Math.min(maxKara, Math.max(0, karaCount));
  let snapped: KaraCardCount = 0;
  for (const k of KARA_COUNTS) {
    if (k <= target) snapped = k;
  }
  return snapped;
}

export interface SelectedGameDeck {
  fieldPoems: Poem[];
  readingDeck: Poem[];
}

export function selectGamePoems(
  poems: readonly Poem[],
  settings: Pick<ProfileSettings, 'cardCount' | 'karaCount' | 'setMode' | 'goshikiColor'>,
  perPoem: Readonly<Record<number, PoemStat>>,
  rng: RandomFn = Math.random,
): SelectedGameDeck {
  let pool: Poem[] = [];

  if (settings.setMode === 'featured') {
    const primary = shuffle(
      poems.filter((p) => p.hasArt),
      rng,
    );
    const others = shuffle(
      poems.filter((p) => !p.hasArt),
      rng,
    );
    pool = primary.concat(others);
  } else if (settings.setMode === 'goshiki') {
    const primary = shuffle(
      poems.filter((p) => p.color === settings.goshikiColor),
      rng,
    );
    const others = shuffle(
      poems.filter((p) => p.color !== settings.goshikiColor),
      rng,
    );
    pool = primary.concat(others);
  } else if (settings.setMode === 'kimariji12') {
    const primary = shuffle(
      poems.filter((p) => p.kimarijiLen <= 2),
      rng,
    );
    const others = shuffle(
      poems.filter((p) => p.kimarijiLen > 2),
      rng,
    );
    pool = primary.concat(others);
  } else if (settings.setMode === 'weak') {
    const scored = poems
      .map((p) => {
        const ps = perPoem[p.id];
        if (!ps || ps.seen === 0) {
          return { p, score: 50 + rng() * 10 };
        }
        const acc = (ps.taken / ps.seen) * 100;
        const otPenalty = ps.otetsuki * 18;
        return { p, score: acc - otPenalty };
      })
      .sort((a, b) => a.score - b.score);
    pool = scored.map((item) => item.p);
  } else {
    pool = shuffle(poems, rng);
  }

  const cardCount = Math.min(poems.length, settings.cardCount);
  const karaCount = sanitizeKaraCount(settings.cardCount, settings.karaCount);

  const fieldPoems = pool.slice(0, cardCount);
  const remaining = shuffle(pool.slice(cardCount), rng);
  const karaPoems = remaining.slice(0, karaCount);
  const readingDeck = shuffle(fieldPoems.concat(karaPoems), rng);

  return {
    fieldPoems: shuffle(fieldPoems, rng),
    readingDeck,
  };
}
