import { translate } from '../i18n';
import type { AppStorageStateV3, ProfileData } from '../types/models';
import {
  createDefaultAppStateV3,
  createDefaultMatchStats,
  createDefaultProfile,
  createDefaultProgression,
  createDefaultTrainingData,
  detectBrowserLanguage,
  MAX_PROFILE_NAME_LENGTH,
  MAX_PROFILES,
  migrateLegacyV1OrV2ToV3,
  parseAndSanitizeV3State,
  sanitizeProfileName,
} from './migration';
import {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  STORAGE_KEY_V3,
  type CreateProfileInput,
  type KeyValueStorage,
  type SingleProfileImportMode,
  type StorageRepository,
  type UpdateProfileMetaInput,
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
  private idSeq = 0;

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

  private generateProfileId(existing: Record<string, ProfileData>): string {
    for (let attempt = 0; attempt < 16; attempt++) {
      this.idSeq += 1;
      const ts = Date.now().toString(36);
      const rand = Math.random().toString(36).slice(2, 7);
      const candidate = `prof_${ts}_${this.idSeq}_${rand}`;
      if (!Object.prototype.hasOwnProperty.call(existing, candidate)) {
        return candidate;
      }
    }
    return `prof_${Date.now()}_${Object.keys(existing).length + 1}`;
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
        if (
          typeof parsedLegacy === 'object' &&
          parsedLegacy !== null &&
          !Array.isArray(parsedLegacy)
        ) {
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

  createProfile(input: CreateProfileInput): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const existingIds = Object.keys(state.profiles);
    if (existingIds.length >= MAX_PROFILES) {
      return state;
    }

    const nextId = this.generateProfileId(state.profiles);
    const lang = detectBrowserLanguage(this.navigatorLang);
    const fallbackName = translate(lang, 'profile.defaultName', { n: existingIds.length + 1 });
    const cleanName = sanitizeProfileName(input.name, MAX_PROFILE_NAME_LENGTH, fallbackName);
    const newProfile = createDefaultProfile({
      id: nextId,
      name: cleanName,
      nowIso: this.nowProvider(),
      lang,
      partnerPoemId: input.partnerPoemId,
    });

    const nextState: AppStorageStateV3 = {
      ...state,
      activeProfileId: nextId,
      profiles: {
        ...state.profiles,
        [nextId]: newProfile,
      },
    };
    this.saveState(nextState);
    return nextState;
  }

  updateProfileMeta(profileId: string, patch: UpdateProfileMetaInput): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    if (!Object.prototype.hasOwnProperty.call(state.profiles, profileId)) {
      return state;
    }
    const target = state.profiles[profileId];

    const nextName =
      patch.name !== undefined
        ? sanitizeProfileName(patch.name, MAX_PROFILE_NAME_LENGTH, target.meta.name)
        : target.meta.name;

    const nextPartnerPoemId =
      patch.partnerPoemId !== undefined &&
      Number.isInteger(patch.partnerPoemId) &&
      patch.partnerPoemId >= 1 &&
      patch.partnerPoemId <= 100
        ? patch.partnerPoemId
        : target.settings.partnerPoemId;

    const updatedProfile: ProfileData = {
      ...target,
      meta: {
        ...target.meta,
        name: nextName,
      },
      settings: {
        ...target.settings,
        partnerPoemId: nextPartnerPoemId,
      },
    };

    const nextState: AppStorageStateV3 = {
      ...state,
      profiles: {
        ...state.profiles,
        [profileId]: updatedProfile,
      },
    };
    this.saveState(nextState);
    return nextState;
  }

  switchProfile(profileId: string): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    if (!Object.prototype.hasOwnProperty.call(state.profiles, profileId)) {
      return state;
    }
    if (state.activeProfileId === profileId) {
      return state;
    }
    const nextState: AppStorageStateV3 = {
      ...state,
      activeProfileId: profileId,
    };
    this.saveState(nextState);
    return nextState;
  }

  deleteProfile(profileId: string): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const ids = Object.keys(state.profiles);
    if (ids.length <= 1 || !Object.prototype.hasOwnProperty.call(state.profiles, profileId)) {
      return state;
    }

    const nextProfiles: Record<string, ProfileData> = {};
    for (const [id, prof] of Object.entries(state.profiles)) {
      if (id !== profileId) {
        nextProfiles[id] = prof;
      }
    }

    const remainingIds = Object.keys(nextProfiles);
    const nextActiveId =
      state.activeProfileId === profileId ||
      !Object.prototype.hasOwnProperty.call(nextProfiles, state.activeProfileId)
        ? remainingIds[0]
        : state.activeProfileId;

    const nextState: AppStorageStateV3 = {
      ...state,
      activeProfileId: nextActiveId,
      profiles: nextProfiles,
    };
    this.saveState(nextState);
    return nextState;
  }

  replaceAllProfiles(nextState: AppStorageStateV3): AppStorageStateV3 {
    const current = this.cachedState ?? this.loadState();
    const clean = parseAndSanitizeV3State(nextState, {
      nowIso: this.nowProvider(),
      navigatorLang: this.navigatorLang,
    });
    if (!clean) {
      return current;
    }
    this.saveState(clean);
    return clean;
  }

  importSingleProfile(profile: ProfileData, mode: SingleProfileImportMode): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const existingIds = Object.keys(state.profiles);

    if (mode === 'add') {
      if (existingIds.length >= MAX_PROFILES) {
        return state;
      }
      const preferredId = profile.meta.id;
      const canReuseId =
        /^[A-Za-z0-9_-]{1,64}$/.test(preferredId) &&
        !Object.prototype.hasOwnProperty.call(state.profiles, preferredId);
      const nextId = canReuseId ? preferredId : this.generateProfileId(state.profiles);

      const candidateState: AppStorageStateV3 = {
        schemaVersion: 3,
        activeProfileId: nextId,
        profiles: {
          ...state.profiles,
          [nextId]: {
            ...profile,
            meta: {
              ...profile.meta,
              id: nextId,
            },
          },
        },
      };
      return this.replaceAllProfiles(candidateState);
    }

    const active = this.getActiveProfile();
    const targetId = active.meta.id;
    const candidateState: AppStorageStateV3 = {
      schemaVersion: 3,
      activeProfileId: targetId,
      profiles: {
        ...state.profiles,
        [targetId]: {
          ...profile,
          meta: {
            ...profile.meta,
            id: targetId,
          },
        },
      },
    };
    return this.replaceAllProfiles(candidateState);
  }

  resetProfileStats(profileId?: string): AppStorageStateV3 {
    const state = this.cachedState ?? this.loadState();
    const targetId = profileId ?? state.activeProfileId;
    if (!Object.prototype.hasOwnProperty.call(state.profiles, targetId)) {
      return state;
    }
    const target = state.profiles[targetId];

    const resetProg = createDefaultProgression();
    const nextProfile: ProfileData = {
      ...target,
      matchStats: createDefaultMatchStats(),
      training: createDefaultTrainingData(),
      progression: {
        ...resetProg,
        unlockStep: target.progression.unlockStep,
        onboardingDone: target.progression.onboardingDone,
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
