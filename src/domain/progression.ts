import { BADGES, POEMS, RANKS, type BadgeDefinition, type RankDefinition } from '../data/poems';
import type {
  BadgeId,
  FieldCardCount,
  Poem,
  PoemGradeId,
  PoemStat,
  ProfileMatchStats,
} from '../types/models';

export interface RankProgressInfo {
  current: RankDefinition;
  next: RankDefinition | null;
  level: number;
  pct: number;
}

export function getRankInfo(xp: number): RankProgressInfo {
  let current = RANKS[0];
  let next: RankDefinition | null = RANKS[1] ?? null;

  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }

  const level = Math.floor(xp / 100) + 1;
  const pct = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;

  return { current, next, level, pct };
}

export function getCollectedCount(perPoem: Readonly<Record<number, PoemStat>>): number {
  return Object.values(perPoem).filter((ps) => ps && ps.taken > 0).length;
}

export function computeGlobalAvgMs(perPoem: Readonly<Record<number, PoemStat>>): number | null {
  let sumMs = 0;
  let sumTaken = 0;
  for (const ps of Object.values(perPoem)) {
    if (!ps) continue;
    sumMs += ps.totalMs || 0;
    sumTaken += ps.taken || 0;
  }
  return sumTaken > 0 ? Math.round(sumMs / sumTaken) : null;
}

export function calculateMatchXp(params: {
  playerTaken: number;
  karaAvoided: number;
  sessionHadOtetsuki: boolean;
  maxCombo: number;
}): number {
  return (
    params.playerTaken * 12 +
    params.karaAvoided * 8 +
    (params.sessionHadOtetsuki ? 0 : 25) +
    params.maxCombo * 3
  );
}

export interface BadgeEvaluationInput {
  matchStats: ProfileMatchStats;
  unlockedBadges: readonly BadgeId[];
  maxCombo: number;
  sessionHadOtetsuki: boolean;
  playerTaken: number;
  bestSessionMs: number | null;
  cardCount: FieldCardCount;
  poems?: readonly Poem[];
}

export function evaluateNewBadges(input: BadgeEvaluationInput): {
  newlyUnlocked: BadgeDefinition[];
  nextUnlockedIds: BadgeId[];
} {
  const poemList = input.poems ?? POEMS;
  const nextSet = new Set<BadgeId>(input.unlockedBadges);
  const newlyUnlocked: BadgeDefinition[] = [];

  const tryAdd = (cond: boolean, id: BadgeId) => {
    if (!cond || nextSet.has(id)) return;
    nextSet.add(id);
    const def = BADGES.find((b) => b.id === id);
    if (def) newlyUnlocked.push(def);
  };

  tryAdd(input.matchStats.totalGames >= 1, 'first_game');
  tryAdd(input.bestSessionMs !== null && input.bestSessionMs < 1000, 'speed_1s');
  tryAdd(input.bestSessionMs !== null && input.bestSessionMs < 500, 'speed_05s');
  tryAdd(input.maxCombo >= 5, 'combo_5');
  tryAdd(input.maxCombo >= 10, 'combo_10');
  tryAdd(input.matchStats.totalKaraAvoided >= 5, 'kara_5');
  tryAdd(!input.sessionHadOtetsuki && input.playerTaken > 0, 'perfect_game');
  tryAdd(input.cardCount >= 50, 'cards_50');
  tryAdd(input.matchStats.totalTaken >= 100, 'total_100');

  const k1Ids = poemList.filter((p) => p.kimarijiLen === 1).map((p) => p.id);
  const k1All =
    k1Ids.length > 0 &&
    k1Ids.every((id) => {
      const ps = input.matchStats.perPoem[id];
      return Boolean(ps && ps.taken > 0);
    });
  tryAdd(k1All, 'kimariji1_master');

  return {
    newlyUnlocked,
    nextUnlockedIds: Array.from(nextSet),
  };
}

export interface PoemAnalyticsRow {
  poem: Poem;
  stat: PoemStat;
  acc: number | null;
  avgMs: number | null;
  grade: PoemGradeId;
}

export function computePoemAnalytics(
  poem: Poem,
  rawStat: PoemStat | undefined,
): PoemAnalyticsRow {
  const stat: PoemStat = rawStat ?? {
    seen: 0,
    taken: 0,
    otetsuki: 0,
    totalMs: 0,
    fastestMs: null,
  };

  const acc = stat.seen > 0 ? Math.round((stat.taken / stat.seen) * 100) : null;
  const avgMs = stat.taken > 0 ? Math.round(stat.totalMs / stat.taken) : null;

  let grade: PoemGradeId = 'none';
  if (stat.seen > 0 && acc !== null) {
    if (acc >= 90 && (avgMs === null || avgMs <= 1200) && stat.otetsuki === 0) {
      grade = 'S';
    } else if (acc >= 75) {
      grade = 'A';
    } else if (acc >= 50) {
      grade = 'B';
    } else {
      grade = 'C';
    }
  }

  return { poem, stat, acc, avgMs, grade };
}
