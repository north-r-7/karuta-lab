import { describe, expect, it } from 'vitest';
import { POEMS } from '../../data/poems';
import { createDefaultMatchStats } from '../../storage/migration';
import type { PoemStat } from '../../types/models';
import {
  calculateMatchXp,
  computeGlobalAvgMs,
  computePoemAnalytics,
  evaluateNewBadges,
  getRankInfo,
} from '../progression';

describe('progression, ranks, badges, and analytics', () => {
  it('returns null without NaN/Infinity on empty stats', () => {
    expect(computeGlobalAvgMs({})).toBeNull();
    const row = computePoemAnalytics(POEMS[0], undefined);
    expect(row.acc).toBeNull();
    expect(row.avgMs).toBeNull();
    expect(row.grade).toBe('none');
  });

  it('computes XP and rank progression accurately across boundaries', () => {
    expect(
      calculateMatchXp({
        playerTaken: 10,
        karaAvoided: 5,
        sessionHadOtetsuki: false,
        maxCombo: 10,
      }),
    ).toBe(10 * 12 + 5 * 8 + 25 + 10 * 3);

    expect(getRankInfo(0).current.id).toBe('apprentice');
    expect(getRankInfo(120).current.id).toBe('kyu5');
    expect(getRankInfo(4200).current.id).toBe('master');
    expect(getRankInfo(5000).next).toBeNull();
    expect(getRankInfo(5000).pct).toBe(100);
  });

  it('unlocks all 10 achievement badges including 1-char kimariji master', () => {
    const perPoem: Record<number, PoemStat> = {};
    for (const p of POEMS.filter((poem) => poem.kimarijiLen === 1)) {
      perPoem[p.id] = { seen: 1, taken: 1, otetsuki: 0, totalMs: 400, fastestMs: 400 };
    }

    const matchStats = {
      ...createDefaultMatchStats(),
      totalGames: 1,
      totalRounds: 100,
      totalTaken: 100,
      totalKaraAvoided: 5,
      fastestMs: 380,
      perPoem,
    };

    const { newlyUnlocked } = evaluateNewBadges({
      matchStats,
      unlockedBadges: [],
      maxCombo: 10,
      sessionHadOtetsuki: false,
      playerTaken: 50,
      bestSessionMs: 380,
      cardCount: 50,
      poems: POEMS,
    });

    expect(newlyUnlocked.map((b) => b.id)).toEqual([
      'first_game',
      'speed_1s',
      'speed_05s',
      'combo_5',
      'combo_10',
      'kara_5',
      'perfect_game',
      'cards_50',
      'total_100',
      'kimariji1_master',
    ]);
  });

  it('evaluates poem grades S, A, B, C accurately', () => {
    const p = POEMS[0];
    expect(
      computePoemAnalytics(p, { seen: 10, taken: 10, otetsuki: 0, totalMs: 9000, fastestMs: 700 })
        .grade,
    ).toBe('S');
    expect(
      computePoemAnalytics(p, { seen: 10, taken: 8, otetsuki: 1, totalMs: 9000, fastestMs: 900 })
        .grade,
    ).toBe('A');
    expect(
      computePoemAnalytics(p, { seen: 10, taken: 6, otetsuki: 0, totalMs: 9000, fastestMs: 900 })
        .grade,
    ).toBe('B');
    expect(
      computePoemAnalytics(p, { seen: 10, taken: 3, otetsuki: 2, totalMs: 5000, fastestMs: 1500 })
        .grade,
    ).toBe('C');
  });
});
