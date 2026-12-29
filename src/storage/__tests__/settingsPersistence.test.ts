import { describe, expect, it } from 'vitest';
import { sanitizeKaraCount } from '../../domain/deckBuilder';
import type { SkinId, TempoId } from '../../types/models';
import { LocalStorageAdapter } from '../localStorageAdapter';
import type { KeyValueStorage } from '../storageRepository';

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

describe('Settings persistence & backward compatibility', () => {
  it('persists all 4 skin themes, display assists, audio toggles, and tempo across reloads', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    repo.loadState();

    const skins: SkinId[] = ['tatami', 'sakura', 'cyber', 'pastel'];
    for (const skinId of skins) {
      const state = repo.updateActiveProfile((prof) => ({
        ...prof,
        settings: { ...prof.settings, skinId },
      }));
      expect(state.profiles.default.settings.skinId).toBe(skinId);
    }

    const tempos: TempoId[] = ['slow', 'normal', 'pro', 'fast'];
    for (const tempoId of tempos) {
      const state = repo.updateActiveProfile((prof) => ({
        ...prof,
        settings: { ...prof.settings, tempoId },
      }));
      expect(state.profiles.default.settings.tempoId).toBe(tempoId);
    }

    repo.updateActiveProfile((prof) => ({
      ...prof,
      settings: {
        ...prof.settings,
        skinId: 'cyber',
        tempoId: 'pro',
        hiraganaOnly: true,
        horizontalText: true,
        showKimariji: false,
        showCardHint: false,
        voiceOn: false,
        soundOn: false,
        cardCount: 100,
        karaCount: sanitizeKaraCount(100, 30),
      },
    }));

    // Simulate reload with a brand new adapter instance reading the same storage
    const reloadedRepo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    const reloaded = reloadedRepo.loadState().profiles.default.settings;

    expect(reloaded.skinId).toBe('cyber');
    expect(reloaded.tempoId).toBe('pro');
    expect(reloaded.hiraganaOnly).toBe(true);
    expect(reloaded.horizontalText).toBe(true);
    expect(reloaded.showKimariji).toBe(false);
    expect(reloaded.showCardHint).toBe(false);
    expect(reloaded.voiceOn).toBe(false);
    expect(reloaded.soundOn).toBe(false);
    expect(reloaded.cardCount).toBe(100);
    expect(reloaded.karaCount).toBe(0);
  });

  it('preserves user settings (skin, assists, audio, tempo) when resetting match stats from SettingsView', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    repo.loadState();

    repo.updateActiveProfile((prof) => ({
      ...prof,
      settings: {
        ...prof.settings,
        skinId: 'pastel',
        hiraganaOnly: true,
        horizontalText: true,
        tempoId: 'slow',
        soundOn: false,
      },
      matchStats: {
        ...prof.matchStats,
        totalGames: 5,
        totalRounds: 50,
        totalTaken: 45,
      },
      progression: {
        ...prof.progression,
        xp: 400,
        unlockedBadges: ['first_game'],
      },
    }));

    const afterReset = repo.resetProfileStats('default').profiles.default;

    expect(afterReset.matchStats.totalGames).toBe(0);
    expect(afterReset.matchStats.totalTaken).toBe(0);
    expect(afterReset.progression.xp).toBe(0);
    expect(afterReset.progression.unlockedBadges).toEqual([]);

    // Settings remain intact
    expect(afterReset.settings.skinId).toBe('pastel');
    expect(afterReset.settings.hiraganaOnly).toBe(true);
    expect(afterReset.settings.horizontalText).toBe(true);
    expect(afterReset.settings.tempoId).toBe('slow');
    expect(afterReset.settings.soundOn).toBe(false);
  });
});
