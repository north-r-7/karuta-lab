import type { AppStorageStateV3, ProfileData } from '../types/models';
import {
  createDefaultAppStateV3,
  createDefaultMatchStats,
  createDefaultProgression,
  detectBrowserLanguage,
  migrateLegacyV1OrV2ToV3,
  parseAndSanitizeV3State,
} from './migration';
import {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  STORAGE_KEY_V3,
  type KeyValueStorage,
  type StorageRepository,
} from './storageRepository';

class InMemoryStorage implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

function resolveDefaultStorage(): KeyValueStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or sandboxed iframe blocking localStorage access
  }
  return new InMemoryStorage();
}

export interface LocalStorageAdapterOptions {
  storage?: KeyValueStorage;
  navigatorLang?: string;
  nowProvider?: () => string;
}

export class LocalStorageAdapter implements StorageRepository {
  private readonly storage: KeyValueStorage;
  private readonly navigatorLang?: string;
  private readonly nowProvider: () => string;
  private cachedState: AppStorageStateV3 | null = null;

  constructor(options?: LocalStorageAdapterOptions) {
    this.storage = options?.storage ?? resolveDefaultStorage();
    this.navigatorLang = options?.navigatorLang;
    this.nowProvider = options?.nowProvider ?? (() => new Date().toISOString());
  }

  private safeGet(key: string): string | null {
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeSet(key: string, value: string): void {
    try {
      this.storage.setItem(key, value);
    } catch {
      // QuotaExceededError or SecurityError: keep in-memory cachedState operational
    }
  }

  private safeRemove(key: string): void {
    try {
      this.storage.removeItem(key);
    } catch {
      // Ignore storage access failures
    }
  }

  loadState(): AppStorageStateV3 {
    const nowIso = this.nowProvider();
    const rawV3 = this.safeGet(STORAGE_KEY_V3);

    if (rawV3 !== null) {
      try {
        const parsedV3 = JSON.parse(rawV3) as unknown;
        const cleanV3 = parseAndSanitizeV3State(parsedV3, {
          nowIso,
          navigatorLang: this.navigatorLang,
        });
        if (cleanV3) {
          this.cachedState = cleanV3;
          return cleanV3;
        }
      } catch {
        // Corrupted v3 JSON -> attempt legacy migration fallback below
      }
    }

    // Migrate from karuta_lab_state_v2 -> karuta_lab_state_v1 -> fresh v3 default.
    // Per REQUIREMENTS.md §2.3, legacy v2/v1 keys are NOT deleted on migration.
    for (const legacyKey of [STORAGE_KEY_V2, STORAGE_KEY_V1]) {
      const rawLegacy = this.safeGet(legacyKey);
      if (rawLegacy === null) continue;
      try {
        const parsedLegacy = JSON.parse(rawLegacy) as unknown;
        if (typeof parsedLegacy === 'object' && parsedLegacy !== null && !Array.isArray(parsedLegacy)) {
          const migrated = migrateLegacyV1OrV2ToV3(parsedLegacy, {
            nowIso,
            navigatorLang: this.navigatorLang,
          });
          this.saveState(migrated);
          return migrated;
        }
      } catch {
        // Corrupted legacy key -> continue checking next fallback
      }
    }

    const fresh = createDefaultAppStateV3({
      nowIso,
      lang: detectBrowserLanguage(this.navigatorLang),
    });
    this.saveState(fresh);
    return fresh;
  }

  saveState(state: AppStorageStateV3): void {
    this.cachedState = state;
    this.safeSet(STORAGE_KEY_V3, JSON.stringify(state));
  }

  getActiveProfile(): ProfileData {
    const state = this.cachedState ?? this.loadState();
    return (
      state.profiles[state.activeProfileId] ??
      state.profiles[Object.keys(state.profiles)[0]]
    );
  }

  updateActiveProfile(updater: (profile: ProfileData) => ProfileData): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const active = this.getActiveProfile();
    const updatedProfile = updater(active);
    const nextState: AppStorageStateV3 = {
      ...state,
      profiles: {
        ...state.profiles,
        [active.meta.id]: updatedProfile,
      },
    };
    this.saveState(nextState);
    return nextState;
  }

  resetProfileStats(profileId?: string): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const targetId = profileId ?? state.activeProfileId;
    const target = state.profiles[targetId];
    if (!target) return state;

    const resetProg = createDefaultProgression();
    const nextProfile: ProfileData = {
      ...target,
      matchStats: createDefaultMatchStats(),
      progression: {
        ...target.progression,
        xp: resetProg.xp,
        unlockedBadges: resetProg.unlockedBadges,
      },
    };

    const nextState: AppStorageStateV3 = {
      ...state,
      profiles: {
        ...state.profiles,
        [targetId]: nextProfile,
      },
    };
    this.saveState(nextState);
    return nextState;
  }

  resetAllData(): AppStorageStateV3 {
    this.safeRemove(STORAGE_KEY_V3);
    this.safeRemove(STORAGE_KEY_V2);
    this.safeRemove(STORAGE_KEY_V1);

    const fresh = createDefaultAppStateV3({
      nowIso: this.nowProvider(),
      lang: detectBrowserLanguage(this.navigatorLang),
    });
    this.saveState(fresh);
    return fresh;
  }
}

export const defaultStorageRepository: StorageRepository = new LocalStorageAdapter();
