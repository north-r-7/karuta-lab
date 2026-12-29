import { describe, expect, it } from 'vitest';
import { LocalStorageAdapter } from '../localStorageAdapter';
import {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  STORAGE_KEY_V3,
  type KeyValueStorage,
} from '../storageRepository';

class MockStorage implements KeyValueStorage {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('StorageRepository & v1/v2 -> v3 migration', () => {
  it('creates a default v3 state on fresh launch and detects browser language', () => {
    const storageJa = new MockStorage();
    const repoJa = new LocalStorageAdapter({
      storage: storageJa,
      navigatorLang: 'ja-JP',
      nowProvider: () => '2026-12-29T00:00:00.000Z',
    });

    const stateJa = repoJa.loadState();
    expect(stateJa.schemaVersion).toBe(3);
    expect(stateJa.activeProfileId).toBe('default');
    const profJa = stateJa.profiles.default;
    expect(profJa.meta.name).toBe('プレイヤー1');
    expect(profJa.settings.lang).toBe('ja');
    expect(profJa.settings.cardStyle).toBe('modern');
    expect(profJa.settings.allUnlocked).toBe(false);
    expect(profJa.progression.onboardingDone).toBe(false);
    expect(profJa.progression.unlockStep).toBe(1);
    expect(storageJa.getItem(STORAGE_KEY_V3)).toBeTruthy();

    const storageEn = new MockStorage();
    const repoEn = new LocalStorageAdapter({
      storage: storageEn,
      navigatorLang: 'en-US',
    });
    expect(repoEn.loadState().profiles.default.settings.lang).toBe('en');
  });

  it('migrates karuta_lab_state_v2 to v3 non-destructively and maps all fields per REQUIREMENTS.md §2.3', () => {
    const storage = new MockStorage();
    const legacyV2 = {
      settings: {
        cardCount: 50,
        karaCount: 50,
        setMode: 'goshiki',
        goshikiColor: 'pink',
        opponentMode: 'hard',
        partnerPoemId: 9,
        tempoId: 'pro',
        skinId: 'cyber',
        hiraganaOnly: true,
        verticalText: false, // Legacy verticalText=false -> horizontalText=true
        showKimariji: false,
        showCardHint: true,
        voiceOn: false,
        soundOn: false,
      },
      stats: {
        xp: 750,
        totalGames: 4,
        totalRounds: 80,
        totalTaken: 64,
        totalOtetsuki: 3,
        totalKaraAvoided: 12,
        fastestMs: 420,
        history: [
          {
            date: '12/28 19:00',
            cardCount: 20,
            karaCount: 10,
            acc: 85,
            avgMs: 910,
            otetsuki: 1,
          },
        ],
        perPoem: {
          9: { seen: 5, taken: 4, otetsuki: 1, totalMs: 3200, fastestMs: 420 },
        },
        unlockedBadges: ['first_game', 'speed_05s', 'unknown_invalid_badge'],
      },
    };
    const rawV2Json = JSON.stringify(legacyV2);
    storage.setItem(STORAGE_KEY_V2, rawV2Json);

    const repo = new LocalStorageAdapter({
      storage,
      navigatorLang: 'ja',
      nowProvider: () => '2026-12-29T12:00:00.000Z',
    });

    const migrated = repo.loadState();
    const prof = migrated.profiles.default;

    // Settings migration
    expect(prof.settings.cardCount).toBe(50);
    expect(prof.settings.karaCount).toBe(50);
    expect(prof.settings.setMode).toBe('goshiki');
    expect(prof.settings.goshikiColor).toBe('pink');
    expect(prof.settings.opponentMode).toBe('hard');
    expect(prof.settings.partnerPoemId).toBe(9);
    expect(prof.settings.tempoId).toBe('pro');
    expect(prof.settings.skinId).toBe('cyber');
    expect(prof.settings.hiraganaOnly).toBe(true);
    expect(prof.settings.horizontalText).toBe(true);
    expect(prof.settings.showKimariji).toBe(false);
    expect(prof.settings.showCardHint).toBe(true);
    expect(prof.settings.voiceOn).toBe(false);
    expect(prof.settings.soundOn).toBe(false);
    expect(prof.settings.allUnlocked).toBe(true); // totalGames > 0 -> true

    // MatchStats migration
    expect(prof.matchStats.totalGames).toBe(4);
    expect(prof.matchStats.totalTaken).toBe(64);
    expect(prof.matchStats.fastestMs).toBe(420);
    expect(prof.matchStats.history).toHaveLength(1);
    expect(prof.matchStats.history[0].assistUsed).toBeUndefined();
    expect(prof.matchStats.perPoem[9]).toEqual({
      seen: 5,
      taken: 4,
      otetsuki: 1,
      totalMs: 3200,
      fastestMs: 420,
    });

    // Progression & Training migration
    expect(prof.progression.xp).toBe(750);
    expect(prof.progression.unlockedBadges).toEqual(['first_game', 'speed_05s']);
    expect(prof.progression.onboardingDone).toBe(true);
    expect(prof.progression.unlockStep).toBe(1);
    expect(prof.training).toEqual({
      memorization: {},
      mnemonics: {},
      fudanagashi: { bestMsBySet: {}, history: [] },
    });

    // Non-destructive rollback guarantee: v2 key MUST still exist unchanged
    expect(storage.getItem(STORAGE_KEY_V2)).toBe(rawV2Json);
    expect(storage.getItem(STORAGE_KEY_V3)).toBeTruthy();
  });

  it('falls back to karuta_lab_state_v1 when v2 is missing or corrupted', () => {
    const storage = new MockStorage();
    storage.setItem(STORAGE_KEY_V2, '{broken-json');
    const rawV1 = JSON.stringify({
      settings: { verticalText: true, cardCount: 100, karaCount: 30 },
      stats: { totalGames: 0, xp: 0 },
    });
    storage.setItem(STORAGE_KEY_V1, rawV1);

    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja' });
    const state = repo.loadState();
    const prof = state.profiles.default;

    expect(prof.settings.horizontalText).toBe(false); // verticalText=true -> horizontalText=false
    expect(prof.settings.cardCount).toBe(100);
    expect(prof.settings.karaCount).toBe(0); // Clamped because cardCount=100
    expect(prof.settings.allUnlocked).toBe(false); // totalGames === 0
    expect(prof.progression.onboardingDone).toBe(false);
    expect(storage.getItem(STORAGE_KEY_V1)).toBe(rawV1);
  });

  it('recovers gracefully from corrupted v3 JSON and throwing storage implementations', () => {
    const storage = new MockStorage();
    storage.setItem(STORAGE_KEY_V3, 'not-valid-json!!!');
    const repo = new LocalStorageAdapter({ storage });
    const state = repo.loadState();
    expect(state.schemaVersion).toBe(3);
    expect(state.profiles.default.settings.cardCount).toBe(10);

    const throwingStorage: KeyValueStorage = {
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
      removeItem() {
        throw new Error('SecurityError');
      },
    };
    const safeRepo = new LocalStorageAdapter({ storage: throwingStorage });
    const fallbackState = safeRepo.loadState();
    expect(fallbackState.profiles.default.meta.id).toBe('default');
    const updated = safeRepo.updateActiveProfile((p) => ({
      ...p,
      settings: { ...p.settings, skinId: 'sakura' },
    }));
    expect(updated.profiles.default.settings.skinId).toBe('sakura');
  });

  it('distinguishes resetProfileStats (keeps legacy keys) from resetAllData (deletes v3, v2, and v1)', () => {
    const storage = new MockStorage();
    storage.setItem(
      STORAGE_KEY_V2,
      JSON.stringify({
        settings: { skinId: 'sakura' },
        stats: { xp: 500, totalGames: 3, totalTaken: 25, unlockedBadges: ['first_game'] },
      }),
    );
    storage.setItem(STORAGE_KEY_V1, JSON.stringify({ stats: { totalGames: 1 } }));

    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja' });
    repo.loadState();

    // 1. resetProfileStats keeps settings & legacy backup keys intact
    const afterProfileReset = repo.resetProfileStats();
    expect(afterProfileReset.profiles.default.matchStats.totalGames).toBe(0);
    expect(afterProfileReset.profiles.default.progression.xp).toBe(0);
    expect(afterProfileReset.profiles.default.progression.unlockedBadges).toEqual([]);
    expect(afterProfileReset.profiles.default.settings.skinId).toBe('sakura');
    expect(storage.getItem(STORAGE_KEY_V2)).not.toBeNull();
    expect(storage.getItem(STORAGE_KEY_V1)).not.toBeNull();

    // 2. resetAllData deletes v3, v2, and v1 completely and reinitializes clean v3
    const afterFullReset = repo.resetAllData();
    expect(storage.getItem(STORAGE_KEY_V2)).toBeNull();
    expect(storage.getItem(STORAGE_KEY_V1)).toBeNull();
    expect(storage.getItem(STORAGE_KEY_V3)).not.toBeNull();
    expect(afterFullReset.profiles.default.settings.skinId).toBe('tatami');
  });
});
