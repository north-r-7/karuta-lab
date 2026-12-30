import { describe, expect, it } from 'vitest';
import {
  buildBackupFilename,
  MAX_BACKUP_BYTES,
  serializeAllProfilesBackup,
  serializeSingleProfileBackup,
  validateBackupJson,
} from '../backupService';
import { LocalStorageAdapter } from '../localStorageAdapter';
import { MAX_PROFILES } from '../migration';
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

describe('Multi-profile management & JSON backup export/import', () => {
  it('creates up to 5 profiles, enforces MAX_PROFILES limit, and sets initial lang from navigator.language', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({
      storage,
      navigatorLang: 'en-GB',
      nowProvider: () => '2026-12-30T10:00:00.000Z',
    });

    const initial = repo.loadState();
    expect(Object.keys(initial.profiles)).toHaveLength(1);
    expect(initial.profiles.default.settings.lang).toBe('en');

    // Add 4 more profiles to reach MAX_PROFILES (5)
    const p2 = repo.createProfile({ name: '  さくら  ', partnerPoemId: 9 });
    const p2Id = p2.activeProfileId;
    expect(p2.profiles[p2Id].meta.name).toBe('さくら');
    expect(p2.profiles[p2Id].settings.partnerPoemId).toBe(9);
    expect(p2.profiles[p2Id].settings.lang).toBe('en');

    repo.createProfile({ name: 'パパ', partnerPoemId: 1 });
    repo.createProfile({ name: 'ママ', partnerPoemId: 57 });
    const atMax = repo.createProfile({ name: 'おばあちゃん', partnerPoemId: 62 });
    expect(Object.keys(atMax.profiles)).toHaveLength(MAX_PROFILES);

    // 6th profile creation must be ignored without overwriting existing 5 profiles
    const overflowAttempt = repo.createProfile({ name: '6人目' });
    expect(Object.keys(overflowAttempt.profiles)).toHaveLength(MAX_PROFILES);
    expect(
      Object.values(overflowAttempt.profiles).some((p) => p.meta.name === '6人目'),
    ).toBe(false);
  });

  it('keeps settings, partner poet, matchStats, training, and progression completely isolated across profile switches', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    repo.loadState();

    // Configure default profile (Parent: competitive 50 cards, cyber skin)
    repo.updateProfileMeta('default', { name: 'パパ', partnerPoemId: 77 });
    repo.updateActiveProfile((prof) => ({
      ...prof,
      settings: {
        ...prof.settings,
        skinId: 'cyber',
        cardCount: 50,
        karaCount: 50,
        hiraganaOnly: false,
        tempoId: 'pro',
      },
      matchStats: {
        ...prof.matchStats,
        totalGames: 12,
        totalRounds: 600,
        totalTaken: 480,
        fastestMs: 310,
      },
      progression: {
        ...prof.progression,
        xp: 1950,
        unlockedBadges: ['first_game', 'speed_05s', 'cards_50'],
      },
    }));

    // Create child profile (Child: 5 cards, pastel skin, hiragana ON)
    const afterChildCreate = repo.createProfile({ name: 'ひなた', partnerPoemId: 9 });
    const childId = afterChildCreate.activeProfileId;
    repo.updateActiveProfile((prof) => ({
      ...prof,
      settings: {
        ...prof.settings,
        skinId: 'pastel',
        cardCount: 5,
        karaCount: 0,
        hiraganaOnly: true,
        tempoId: 'slow',
      },
      matchStats: {
        ...prof.matchStats,
        totalGames: 2,
        totalRounds: 10,
        totalTaken: 9,
      },
      training: {
        ...prof.training,
        mnemonics: { '17': 'ちはやふる からくれない' },
      },
      progression: {
        ...prof.progression,
        xp: 140,
        unlockedBadges: ['first_game'],
      },
    }));

    // Active is currently child
    expect(repo.getActiveProfile().meta.name).toBe('ひなた');
    expect(repo.getActiveProfile().settings.skinId).toBe('pastel');
    expect(repo.getActiveProfile().settings.hiraganaOnly).toBe(true);
    expect(repo.getActiveProfile().progression.xp).toBe(140);

    // Switch back to parent
    repo.switchProfile('default');
    const parent = repo.getActiveProfile();
    expect(parent.meta.name).toBe('パパ');
    expect(parent.settings.skinId).toBe('cyber');
    expect(parent.settings.cardCount).toBe(50);
    expect(parent.settings.hiraganaOnly).toBe(false);
    expect(parent.settings.partnerPoemId).toBe(77);
    expect(parent.matchStats.totalGames).toBe(12);
    expect(parent.progression.xp).toBe(1950);
    expect(parent.training.mnemonics).toEqual({});

    // Edit non-active child profile meta without disturbing active parent profile
    repo.updateProfileMeta(childId, { name: 'ひなた（小1）', partnerPoemId: 62 });
    expect(repo.getActiveProfile().meta.id).toBe('default');

    // Reload from storage and switch to child
    const reloadedRepo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    reloadedRepo.loadState();
    reloadedRepo.switchProfile(childId);
    const childReloaded = reloadedRepo.getActiveProfile();
    expect(childReloaded.meta.name).toBe('ひなた（小1）');
    expect(childReloaded.settings.partnerPoemId).toBe(62);
    expect(childReloaded.settings.skinId).toBe('pastel');
    expect(childReloaded.training.mnemonics['17']).toBe('ちはやふる からくれない');
  });

  it('deletes profiles safely, falls back when deleting active profile, and refuses to delete the last remaining profile', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    repo.loadState();

    const s2 = repo.createProfile({ name: 'サブ1' });
    const sub1Id = s2.activeProfileId;

    // Delete currently active sub1 -> falls back to default
    const afterDeleteSub = repo.deleteProfile(sub1Id);
    expect(afterDeleteSub.activeProfileId).toBe('default');
    expect(Object.keys(afterDeleteSub.profiles)).toEqual(['default']);

    // Attempting to delete the last remaining profile must be refused
    const afterAttemptLast = repo.deleteProfile('default');
    expect(Object.keys(afterAttemptLast.profiles)).toEqual(['default']);
    expect(afterAttemptLast.profiles.default.meta.id).toBe('default');
  });

  it('isolates resetProfileStats to the target profile while resetAllData wipes all profiles and legacy v2/v1 keys', () => {
    const storage = new MockStorage();
    storage.setItem(STORAGE_KEY_V2, JSON.stringify({ stats: { totalGames: 5 } }));
    storage.setItem(STORAGE_KEY_V1, JSON.stringify({ stats: { totalGames: 1 } }));

    const repo = new LocalStorageAdapter({ storage, navigatorLang: 'ja-JP' });
    repo.loadState();

    const created = repo.createProfile({ name: 'キッズ', partnerPoemId: 10 });
    const kidId = created.activeProfileId;
    repo.updateActiveProfile((p) => ({
      ...p,
      settings: { ...p.settings, skinId: 'sakura' },
      matchStats: { ...p.matchStats, totalGames: 3, totalTaken: 20 },
      training: { ...p.training, mnemonics: { '1': 'あきのたの' } },
      progression: { ...p.progression, xp: 300, points: 50, unlockedBadges: ['first_game'] },
    }));

    // Reset only kid profile stats
    const afterKidReset = repo.resetProfileStats(kidId);
    expect(afterKidReset.profiles[kidId].matchStats.totalGames).toBe(0);
    expect(afterKidReset.profiles[kidId].training.mnemonics).toEqual({});
    expect(afterKidReset.profiles[kidId].progression.xp).toBe(0);
    expect(afterKidReset.profiles[kidId].progression.points).toBe(0);
    expect(afterKidReset.profiles[kidId].settings.skinId).toBe('sakura');
    // Default profile (migrated from v2) and legacy keys remain untouched
    expect(afterKidReset.profiles.default.matchStats.totalGames).toBe(5);
    expect(storage.getItem(STORAGE_KEY_V2)).not.toBeNull();
    expect(storage.getItem(STORAGE_KEY_V1)).not.toBeNull();

    // Full reset wipes all profiles and v3/v2/v1
    const afterAllReset = repo.resetAllData();
    expect(Object.keys(afterAllReset.profiles)).toEqual(['default']);
    expect(afterAllReset.profiles.default.matchStats.totalGames).toBe(0);
    expect(storage.getItem(STORAGE_KEY_V3)).not.toBeNull();
    expect(storage.getItem(STORAGE_KEY_V2)).toBeNull();
    expect(storage.getItem(STORAGE_KEY_V1)).toBeNull();
  });

  it('round-trips full-profile and single-profile JSON backups and accepts raw AppStorageStateV3 JSON', () => {
    const srcStorage = new MockStorage();
    const srcRepo = new LocalStorageAdapter({
      storage: srcStorage,
      navigatorLang: 'ja-JP',
      nowProvider: () => '2026-12-30T12:00:00.000Z',
    });
    srcRepo.loadState();
    srcRepo.updateProfileMeta('default', { name: 'あおい', partnerPoemId: 57 });
    srcRepo.updateActiveProfile((p) => ({
      ...p,
      settings: { ...p.settings, skinId: 'sakura', cardCount: 20, karaCount: 10 },
      matchStats: {
        ...p.matchStats,
        totalGames: 2,
        totalRounds: 40,
        totalTaken: 35,
        fastestMs: 480,
        perPoem: { 57: { seen: 3, taken: 3, otetsuki: 0, totalMs: 1800, fastestMs: 480 } },
      },
      progression: { ...p.progression, xp: 450, unlockedBadges: ['first_game', 'speed_05s'] },
    }));
    const withSecond = srcRepo.createProfile({ name: 'れん', partnerPoemId: 24 });
    const renId = withSecond.activeProfileId;

    // 1. Export & validate full backup
    const fullJson = serializeAllProfilesBackup(withSecond, '2026-12-30T12:30:00.000Z');
    const fullValidated = validateBackupJson(fullJson);
    expect(fullValidated.ok).toBe(true);
    if (!fullValidated.ok || fullValidated.payload.scope !== 'all') {
      throw new Error('Expected valid all-profiles backup');
    }

    // Restore into another browser storage
    const destStorage = new MockStorage();
    const destRepo = new LocalStorageAdapter({ storage: destStorage, navigatorLang: 'ja-JP' });
    destRepo.loadState();
    const restoredAll = destRepo.replaceAllProfiles(fullValidated.payload.state);
    expect(Object.keys(restoredAll.profiles)).toHaveLength(2);
    expect(restoredAll.activeProfileId).toBe(renId);
    expect(restoredAll.profiles.default.meta.name).toBe('あおい');
    expect(restoredAll.profiles.default.matchStats.perPoem[57].taken).toBe(3);

    // 2. Also validate raw AppStorageStateV3 JSON directly
    const rawV3Check = validateBackupJson(JSON.stringify(withSecond));
    expect(rawV3Check.ok).toBe(true);

    // 3. Export & import single profile (both add with ID collision handling and overwrite-active)
    const aoiProfile = restoredAll.profiles.default;
    const singleJson = serializeSingleProfileBackup(aoiProfile, '2026-12-30T12:35:00.000Z');
    const singleValidated = validateBackupJson(singleJson);
    expect(singleValidated.ok).toBe(true);
    if (!singleValidated.ok || singleValidated.payload.scope !== 'single-profile') {
      throw new Error('Expected valid single-profile backup');
    }

    // Adding 'default' into destRepo (which already has 'default') allocates a non-colliding ID
    const afterAdd = destRepo.importSingleProfile(singleValidated.payload.profile, 'add');
    expect(Object.keys(afterAdd.profiles)).toHaveLength(3);
    expect(afterAdd.activeProfileId).not.toBe('default');
    expect(afterAdd.profiles[afterAdd.activeProfileId].meta.name).toBe('あおい');

    // Overwriting active profile keeps current activeProfileId while replacing its contents
    const targetActiveId = afterAdd.activeProfileId;
    const renSingle = validateBackupJson(
      serializeSingleProfileBackup(restoredAll.profiles[renId], '2026-12-30T12:40:00.000Z'),
    );
    if (!renSingle.ok || renSingle.payload.scope !== 'single-profile') {
      throw new Error('Expected valid single-profile backup');
    }
    const afterOverwrite = destRepo.importSingleProfile(
      renSingle.payload.profile,
      'overwrite-active',
    );
    expect(Object.keys(afterOverwrite.profiles)).toHaveLength(3);
    expect(afterOverwrite.activeProfileId).toBe(targetActiveId);
    expect(afterOverwrite.profiles[targetActiveId].meta.name).toBe('れん');

    // Filename helper sanitizes unsafe characters
    expect(buildBackupFilename('all', undefined, new Date(2026, 11, 30))).toBe(
      'karuta_lab_backup_all_20261230.json',
    );
    expect(buildBackupFilename('single-profile', 'さくら/テスト*?', new Date(2026, 11, 30))).toBe(
      'karuta_lab_profile_さくら_テスト_20261230.json',
    );
  });

  it('rejects malformed, out-of-range, and adversarial JSON payloads without mutating existing data', () => {
    const storage = new MockStorage();
    const repo = new LocalStorageAdapter({
      storage,
      navigatorLang: 'ja-JP',
      nowProvider: () => '2026-12-30T00:00:00.000Z',
    });
    const baseState = repo.loadState();
    const validBaseJson = serializeAllProfilesBackup(baseState, '2026-12-30T00:00:00.000Z');
    const snapshotBefore = storage.getItem(STORAGE_KEY_V3);

    // 1. Empty & oversized payloads
    expect(validateBackupJson('   ')).toMatchObject({ ok: false, errorCode: 'EMPTY_FILE' });
    const huge = 'x'.repeat(MAX_BACKUP_BYTES + 10);
    expect(validateBackupJson(huge)).toMatchObject({ ok: false, errorCode: 'FILE_TOO_LARGE' });

    // 2. Broken JSON syntax
    expect(validateBackupJson('{broken: json')).toMatchObject({
      ok: false,
      errorCode: 'INVALID_JSON',
    });

    // 3. Unsupported formats (legacy stats-only export, wrong schemaVersion, array root)
    expect(
      validateBackupJson(JSON.stringify({ xp: 100, totalGames: 2, unlockedBadges: [] })),
    ).toMatchObject({ ok: false, errorCode: 'UNSUPPORTED_FORMAT' });
    expect(
      validateBackupJson(
        JSON.stringify({
          format: 'karuta-lab-backup',
          schemaVersion: 2,
          scope: 'all',
          exportedAt: '2026-12-30T00:00:00.000Z',
          state: baseState,
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'UNSUPPORTED_FORMAT' });
    expect(validateBackupJson('[]')).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    // 4. More than 5 profiles
    const sixProfiles: Record<string, unknown> = {};
    for (let i = 1; i <= 6; i++) {
      sixProfiles[`p${i}`] = {
        ...baseState.profiles.default,
        meta: { ...baseState.profiles.default.meta, id: `p${i}`, name: `P${i}` },
      };
    }
    expect(
      validateBackupJson(
        JSON.stringify({ schemaVersion: 3, activeProfileId: 'p1', profiles: sixProfiles }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'TOO_MANY_PROFILES' });

    // 5. Domain & range violations (cardCount + karaCount > 100, negative stats, invalid poem ID, unknown badge, invalid name)
    const mutateEnvelope = (mutator: (draft: Record<string, any>) => void) => {
      const clone = JSON.parse(validBaseJson) as Record<string, any>;
      mutator(clone);
      return JSON.stringify(clone);
    };

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.settings.cardCount = 100;
          d.state.profiles.default.settings.karaCount = 10;
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.settings.partnerPoemId = 101;
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.matchStats.totalGames = -1;
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.matchStats.perPoem['101'] = {
            seen: 1,
            taken: 1,
            otetsuki: 0,
            totalMs: 500,
            fastestMs: 500,
          };
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.progression.unlockedBadges = ['non_existent_badge'];
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.meta.name = '   ';
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.meta.name = 'あ'.repeat(33);
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    expect(
      validateBackupJson(
        mutateEnvelope((d) => {
          d.state.profiles.default.meta.name = '太郎\u0000';
        }),
      ),
    ).toMatchObject({ ok: false, errorCode: 'SCHEMA_VIOLATION' });

    // 6. Prototype pollution & excessive depth
    const protoPayload =
      '{"schemaVersion":3,"activeProfileId":"default","profiles":{"__proto__":{"polluted":true}}}';
    expect(validateBackupJson(protoPayload)).toMatchObject({
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
    });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    // 7. XSS-like plain-text string within length limit stays plain text without corruption
    const xssName = '<script>alert(1)</script>';
    const xssCheck = validateBackupJson(
      mutateEnvelope((d) => {
        d.state.profiles.default.meta.name = xssName;
      }),
    );
    expect(xssCheck.ok).toBe(true);
    if (xssCheck.ok && xssCheck.payload.scope === 'all') {
      expect(xssCheck.payload.state.profiles.default.meta.name).toBe(xssName);
    }

    // Existing repository storage was never mutated by any failed validation
    expect(storage.getItem(STORAGE_KEY_V3)).toBe(snapshotBefore);
  });
});
