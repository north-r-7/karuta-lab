import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POEMS } from '../../data/poems';
import { createDefaultProfile } from '../../storage/migration';
import type { ProfileData } from '../../types/models';
import { MatchSessionEngine, type MatchResultSummary, type MatchViewSnapshot } from '../matchSessionEngine';

describe('MatchSessionEngine', () => {
  let fakeNow = 1000;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeNow = 1000;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function advanceTime(ms: number) {
    fakeNow += ms;
    vi.advanceTimersByTime(ms);
  }

  function createEngineHarness(profileOverrides?: Partial<ProfileData['settings']>) {
    const baseProfile = createDefaultProfile({
      nowIso: '2026-12-29T10:00:00.000Z',
      lang: 'ja',
    });
    const profile: ProfileData = {
      ...baseProfile,
      settings: {
        ...baseProfile.settings,
        cardCount: 5,
        karaCount: 0,
        tempoId: 'normal', // charMs = 145
        showKimariji: false,
        showCardHint: false,
        ...profileOverrides,
      },
    };

    let latestSnapshot: MatchViewSnapshot | null = null;
    let finishedProfile: ProfileData | null = null;
    let finishedResult: MatchResultSummary | null = null;

    const engine = new MatchSessionEngine(
      {
        onSnapshotChange: (snap) => {
          latestSnapshot = snap;
        },
        onMatchFinished: (updatedProf, res) => {
          finishedProfile = updatedProf;
          finishedResult = res;
        },
      },
      {
        poems: POEMS,
        nowMs: () => fakeNow,
        wallClock: () => new Date('2026-12-29T15:30:00+09:00'),
        rng: () => 0.25,
      },
    );

    return {
      profile,
      engine,
      getSnapshot: () => latestSnapshot!,
      getFinishedProfile: () => finishedProfile,
      getFinishedResult: () => finishedResult,
    };
  }

  it('calculates post-kimariji reaction speed, early-take clamp (80ms min), and blocks double-tap race conditions', () => {
    const h = createEngineHarness({ cardCount: 5, karaCount: 0 });
    h.engine.startNewGame(h.profile);

    // Advance past 850ms initial delay to begin Round 1
    advanceTime(850);
    const round1Poem = h.getSnapshot().currentPoem!;
    expect(round1Poem).not.toBeNull();

    // Advance to exact kimarijiLen characters (charMs = 145)
    advanceTime(round1Poem.kimarijiLen * 145);
    const kimarijiTime = fakeNow;

    // Player taps 340ms after kimariji passed
    fakeNow += 340;
    h.engine.handleCardTap(round1Poem.id, kimarijiTime + 340);
    // Rapid duplicate tap in the same round MUST be ignored
    h.engine.handleCardTap(round1Poem.id, kimarijiTime + 350);

    expect(h.getSnapshot().playerTaken).toBe(1);
    expect(h.getSnapshot().cutin?.reactionMs).toBe(340);
    expect(h.getSnapshot().cutin?.isFirstTime).toBe(true);

    // Advance 1250ms to start Round 2 -> test early take (before kimariji reached, clamped to 80ms)
    advanceTime(1250);
    const round2Poem = h.getSnapshot().currentPoem!;
    const round2Start = fakeNow;
    h.engine.handleCardTap(round2Poem.id, round2Start + 20); // 20ms < 80ms floor

    expect(h.getSnapshot().playerTaken).toBe(2);
    expect(h.getSnapshot().cutin?.reactionMs).toBe(80);

    h.engine.dispose();
  });

  it('records otetsuki on wrong card, kara card tap, and false kara-pass, and resolves valid kara passes', () => {
    const h = createEngineHarness({ cardCount: 5, karaCount: 5 });
    h.engine.startNewGame(h.profile);
    advanceTime(850);

    // Play through all rounds handling both field cards and kara cards
    let guard = 0;
    let testedOtetsuki = false;
    let testedAutoKara = false;

    while (h.engine.isActive() && guard < 25) {
      guard++;
      const snap = h.getSnapshot();
      const current = snap.currentPoem!;

      if (!snap.isKara) {
        if (!testedOtetsuki) {
          // 1. Wrong manual kara pass when card IS on field -> otetsuki
          h.engine.resolveKaraPass(true);
          expect(h.getSnapshot().otetsukiCount).toBe(1);

          // 2. Tap a different untaken card on field -> otetsuki
          const wrongCard = h
            .getSnapshot()
            .fieldCards.find((fc) => !fc.takenBy && fc.poem.id !== current.id);
          if (wrongCard) {
            h.engine.handleCardTap(wrongCard.poem.id, fakeNow + 100);
            expect(h.getSnapshot().otetsukiCount).toBe(2);
          }
          testedOtetsuki = true;
        }
        h.engine.handleCardTap(current.id, fakeNow + 250);
        advanceTime(1250);
      } else {
        if (!testedAutoKara) {
          // Let reading complete + 1500ms auto kara avoidance
          const charsLen = Array.from(current.kamiRead).length;
          advanceTime(charsLen * 145 + 1500);
          expect(h.getSnapshot().karaAvoided).toBeGreaterThanOrEqual(1);
          advanceTime(1000);
          testedAutoKara = true;
        } else {
          // Manual kara pass button
          h.engine.resolveKaraPass(true);
          advanceTime(1000);
        }
      }
    }

    expect(h.getFinishedResult()).not.toBeNull();
    expect(h.getFinishedResult()!.playerTaken).toBe(5);
    expect(h.getFinishedResult()!.otetsukiCount).toBe(2);
    expect(h.getFinishedProfile()!.matchStats.totalGames).toBe(1);
  });

  it('lets CPU opponent take cards when player does not tap in time', () => {
    const h = createEngineHarness({
      cardCount: 5,
      karaCount: 0,
      opponentMode: 'master', // 260..720ms after kimariji
    });
    h.engine.startNewGame(h.profile);
    advanceTime(850);

    const r1 = h.getSnapshot().currentPoem!;
    advanceTime(r1.kimarijiLen * 145 + 800); // Exceed master max delay (720ms)

    expect(h.getSnapshot().cpuTaken).toBe(1);
    expect(h.getSnapshot().feedback?.tag).toBe('CPU獲得');
    h.engine.dispose();
  });

  it('tracks assistUsed accurately per REQUIREMENTS.md §2.3 (showKimariji/showCardHint only, including mid-match toggle)', () => {
    // Case 1: hiraganaOnly & horizontalText ON, but showKimariji & showCardHint OFF -> assistUsed: false
    const h1 = createEngineHarness({
      cardCount: 5,
      karaCount: 0,
      showKimariji: false,
      showCardHint: false,
      hiraganaOnly: true,
      horizontalText: true,
    });
    h1.engine.startNewGame(h1.profile);
    advanceTime(850);
    for (let i = 0; i < 5; i++) {
      const cur = h1.getSnapshot().currentPoem!;
      h1.engine.handleCardTap(cur.id, fakeNow + 200);
      advanceTime(1250);
    }
    expect(h1.getFinishedResult()!.assistUsed).toBe(false);
    expect(h1.getFinishedProfile()!.matchStats.history.at(-1)?.assistUsed).toBe(false);

    // Case 2: Initially OFF, toggled showCardHint ON mid-game, then toggled OFF -> assistUsed: true
    const h2 = createEngineHarness({
      cardCount: 5,
      karaCount: 0,
      showKimariji: false,
      showCardHint: false,
    });
    h2.engine.startNewGame(h2.profile);
    advanceTime(850);
    h2.engine.syncSettings({ ...h2.profile.settings, showCardHint: true });
    h2.engine.syncSettings({ ...h2.profile.settings, showCardHint: false });
    for (let i = 0; i < 5; i++) {
      const cur = h2.getSnapshot().currentPoem!;
      h2.engine.handleCardTap(cur.id, fakeNow + 200);
      advanceTime(1250);
    }
    expect(h2.getFinishedResult()!.assistUsed).toBe(true);
    expect(h2.getFinishedProfile()!.matchStats.history.at(-1)?.assistUsed).toBe(true);
  });

  it('does not commit partial stats when aborted mid-match', () => {
    const h = createEngineHarness({ cardCount: 5, karaCount: 0 });
    h.engine.startNewGame(h.profile);
    advanceTime(850);
    const cur = h.getSnapshot().currentPoem!;
    h.engine.handleCardTap(cur.id, fakeNow + 200);
    h.engine.abortGame();
    advanceTime(10000);

    expect(h.engine.isActive()).toBe(false);
    expect(h.getFinishedProfile()).toBeNull();
  });
});
