import {
  BADGES,
  FIELD_COUNTS,
  GOSHIKI_COLORS,
  KARA_COUNTS,
  OPPONENT_MODES,
  SET_MODES,
  SKINS,
  TEMPO_IDS,
} from '../data/poems';
import { sanitizeKaraCount } from '../domain/deckBuilder';
import { translate } from '../i18n';
import type {
  AppStorageStateV3,
  BadgeId,
  CardStyleId,
  FieldCardCount,
  GoshikiColor,
  KaraCardCount,
  LanguageCode,
  MatchHistoryEntry,
  OpponentMode,
  PoemStat,
  ProfileData,
  ProfileMatchStats,
  ProfileMeta,
  ProfileProgression,
  ProfileSettings,
  ProfileTrainingData,
  SetMode,
  SkinId,
  TempoId,
} from '../types/models';

export const DEFAULT_PROFILE_ID = 'default';
export const DEFAULT_PROFILE_NAME = translate('ja', 'profile.defaultName', { n: 1 });
export const MAX_PROFILES = 5;
export const MAX_PROFILE_NAME_LENGTH = 20;
export const MAX_IMPORT_PROFILE_NAME_LENGTH = 32;

const VALID_BADGE_IDS = new Set<string>(BADGES.map((b) => b.id));
const VALID_SKIN_IDS = new Set<string>(SKINS.map((s) => s.id));
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/g;

export function sanitizeProfileName(
  raw: unknown,
  maxLength = MAX_PROFILE_NAME_LENGTH,
  fallback = DEFAULT_PROFILE_NAME,
): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(CONTROL_CHAR_REGEX, '').trim();
  if (cleaned.length === 0) return fallback;
  return cleaned.slice(0, maxLength);
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function toNonNegInt(val: unknown, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.floor(val));
}

function toNullablePositiveMs(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return null;
  return Math.round(val);
}

function pickAllowed<T>(val: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(val as T) ? (val as T) : fallback;
}

export function detectBrowserLanguage(navigatorLang?: string): LanguageCode {
  const raw =
    navigatorLang ??
    (typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language
      : 'ja');
  return raw.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

export function createDefaultSettings(
  lang: LanguageCode = detectBrowserLanguage(),
  partnerPoemId = 17,
): ProfileSettings {
  const validPartnerId =
    Number.isInteger(partnerPoemId) && partnerPoemId >= 1 && partnerPoemId <= 100
      ? partnerPoemId
      : 17;
  return {
    cardCount: 10,
    karaCount: 0,
    setMode: 'featured',
    goshikiColor: 'blue',
    opponentMode: 'solo',
    partnerPoemId: validPartnerId,
    tempoId: 'normal',
    skinId: 'tatami',
    hiraganaOnly: false,
    horizontalText: false,
    showKimariji: true,
    showCardHint: false,
    voiceOn: true,
    soundOn: true,
    lang,
    cardStyle: 'modern',
    allUnlocked: false,
  };
}

export function createDefaultMatchStats(): ProfileMatchStats {
  return {
    totalGames: 0,
    totalRounds: 0,
    totalTaken: 0,
    totalOtetsuki: 0,
    totalKaraAvoided: 0,
    fastestMs: null,
    history: [],
    perPoem: {},
  };
}

export function createDefaultTrainingData(): ProfileTrainingData {
  return {
    memorization: {},
    mnemonics: {},
    fudanagashi: {
      bestMsBySet: {},
      history: [],
    },
  };
}

export function createDefaultProgression(): ProfileProgression {
  return {
    xp: 0,
    unlockedBadges: [],
    unlockStep: 1,
    onboardingDone: false,
    points: 0,
    completedMissions: [],
    ownedCosmetics: {
      icons: [],
      frames: [],
      cardBorders: {},
    },
  };
}

export function createDefaultProfile(options?: {
  id?: string;
  name?: string;
  nowIso?: string;
  lang?: LanguageCode;
  partnerPoemId?: number;
}): ProfileData {
  const id = options?.id ?? DEFAULT_PROFILE_ID;
  const lang = options?.lang ?? detectBrowserLanguage();
  const defaultNameForLang = translate(lang, 'profile.defaultName', { n: 1 });
  const name = sanitizeProfileName(
    options?.name ?? defaultNameForLang,
    MAX_IMPORT_PROFILE_NAME_LENGTH,
    defaultNameForLang,
  );
  const createdAt = options?.nowIso ?? new Date().toISOString();
  return {
    meta: { id, name, createdAt },
    settings: createDefaultSettings(lang, options?.partnerPoemId),
    matchStats: createDefaultMatchStats(),
    training: createDefaultTrainingData(),
    progression: createDefaultProgression(),
  };
}

export function createDefaultAppStateV3(options?: {
  nowIso?: string;
  lang?: LanguageCode;
}): AppStorageStateV3 {
  const lang = options?.lang ?? detectBrowserLanguage();
  const profile = createDefaultProfile({
    id: DEFAULT_PROFILE_ID,
    name: translate(lang, 'profile.defaultName', { n: 1 }),
    nowIso: options?.nowIso,
    lang,
  });
  return {
    schemaVersion: 3,
    activeProfileId: DEFAULT_PROFILE_ID,
    profiles: {
      [DEFAULT_PROFILE_ID]: profile,
    },
  };
}

function sanitizeSettings(
  rawSettings: unknown,
  options: { fallbackLang: LanguageCode; defaultAllUnlocked: boolean },
): ProfileSettings {
  const defaults = createDefaultSettings(options.fallbackLang);
  if (!isRecord(rawSettings)) {
    return { ...defaults, allUnlocked: options.defaultAllUnlocked };
  }

  const cardCount = pickAllowed<FieldCardCount>(
    rawSettings.cardCount,
    FIELD_COUNTS,
    defaults.cardCount,
  );
  const rawKara = pickAllowed<KaraCardCount>(
    rawSettings.karaCount,
    KARA_COUNTS,
    defaults.karaCount,
  );
  const karaCount = sanitizeKaraCount(cardCount, rawKara);

  const partnerIdRaw = rawSettings.partnerPoemId;
  const partnerPoemId =
    typeof partnerIdRaw === 'number' &&
    Number.isInteger(partnerIdRaw) &&
    partnerIdRaw >= 1 &&
    partnerIdRaw <= 100
      ? partnerIdRaw
      : defaults.partnerPoemId;

  const skinId: SkinId =
    typeof rawSettings.skinId === 'string' && VALID_SKIN_IDS.has(rawSettings.skinId)
      ? (rawSettings.skinId as SkinId)
      : defaults.skinId;

  let horizontalText = defaults.horizontalText;
  if (typeof rawSettings.horizontalText === 'boolean') {
    horizontalText = rawSettings.horizontalText;
  } else if (typeof rawSettings.verticalText === 'boolean') {
    horizontalText = !rawSettings.verticalText;
  }

  const lang: LanguageCode =
    rawSettings.lang === 'ja' || rawSettings.lang === 'en'
      ? rawSettings.lang
      : options.fallbackLang;

  const cardStyle: CardStyleId =
    rawSettings.cardStyle === 'modern' || rawSettings.cardStyle === 'ogura'
      ? rawSettings.cardStyle
      : defaults.cardStyle;

  const allUnlocked =
    typeof rawSettings.allUnlocked === 'boolean'
      ? rawSettings.allUnlocked
      : options.defaultAllUnlocked;

  return {
    cardCount,
    karaCount,
    setMode: pickAllowed<SetMode>(rawSettings.setMode, SET_MODES, defaults.setMode),
    goshikiColor: pickAllowed<GoshikiColor>(
      rawSettings.goshikiColor,
      GOSHIKI_COLORS,
      defaults.goshikiColor,
    ),
    opponentMode: pickAllowed<OpponentMode>(
      rawSettings.opponentMode,
      OPPONENT_MODES,
      defaults.opponentMode,
    ),
    partnerPoemId,
    tempoId: pickAllowed<TempoId>(rawSettings.tempoId, TEMPO_IDS, defaults.tempoId),
    skinId,
    hiraganaOnly:
      typeof rawSettings.hiraganaOnly === 'boolean'
        ? rawSettings.hiraganaOnly
        : defaults.hiraganaOnly,
    horizontalText,
    showKimariji:
      typeof rawSettings.showKimariji === 'boolean'
        ? rawSettings.showKimariji
        : defaults.showKimariji,
    showCardHint:
      typeof rawSettings.showCardHint === 'boolean'
        ? rawSettings.showCardHint
        : defaults.showCardHint,
    voiceOn: typeof rawSettings.voiceOn === 'boolean' ? rawSettings.voiceOn : defaults.voiceOn,
    soundOn: typeof rawSettings.soundOn === 'boolean' ? rawSettings.soundOn : defaults.soundOn,
    lang,
    cardStyle,
    allUnlocked,
  };
}

function sanitizeHistoryEntry(raw: unknown): MatchHistoryEntry | null {
  if (!isRecord(raw)) return null;
  const entry: MatchHistoryEntry = {
    date: typeof raw.date === 'string' ? raw.date.slice(0, 40) : '',
    cardCount: toNonNegInt(raw.cardCount, 10),
    karaCount: toNonNegInt(raw.karaCount, 0),
    acc: Math.min(100, toNonNegInt(raw.acc, 0)),
    avgMs: toNonNegInt(raw.avgMs, 0),
    otetsuki: toNonNegInt(raw.otetsuki, 0),
  };
  if (typeof raw.assistUsed === 'boolean') {
    entry.assistUsed = raw.assistUsed;
  }
  return entry;
}

function sanitizePerPoem(raw: unknown): Record<number, PoemStat> {
  if (!isRecord(raw)) return {};
  const result: Record<number, PoemStat> = {};
  for (const [key, val] of Object.entries(raw)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > 100 || !isRecord(val)) continue;
    result[id] = {
      seen: toNonNegInt(val.seen, 0),
      taken: toNonNegInt(val.taken, 0),
      otetsuki: toNonNegInt(val.otetsuki, 0),
      totalMs: toNonNegInt(val.totalMs, 0),
      fastestMs: toNullablePositiveMs(val.fastestMs),
    };
  }
  return result;
}

function sanitizeMatchStats(rawStats: unknown): ProfileMatchStats {
  const defaults = createDefaultMatchStats();
  if (!isRecord(rawStats)) return defaults;

  const historyRaw = Array.isArray(rawStats.history) ? rawStats.history : [];
  const history = historyRaw
    .map(sanitizeHistoryEntry)
    .filter((item): item is MatchHistoryEntry => item !== null)
    .slice(-30);

  return {
    totalGames: toNonNegInt(rawStats.totalGames, 0),
    totalRounds: toNonNegInt(rawStats.totalRounds, 0),
    totalTaken: toNonNegInt(rawStats.totalTaken, 0),
    totalOtetsuki: toNonNegInt(rawStats.totalOtetsuki, 0),
    totalKaraAvoided: toNonNegInt(rawStats.totalKaraAvoided, 0),
    fastestMs: toNullablePositiveMs(rawStats.fastestMs),
    history,
    perPoem: sanitizePerPoem(rawStats.perPoem),
  };
}

function sanitizeUnlockedBadges(raw: unknown): BadgeId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<BadgeId>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_BADGE_IDS.has(item)) {
      seen.add(item as BadgeId);
    }
  }
  return Array.from(seen);
}

function sanitizeTrainingData(raw: unknown): ProfileTrainingData {
  const defaults = createDefaultTrainingData();
  if (!isRecord(raw)) return defaults;

  const memorization = isRecord(raw.memorization) ? { ...raw.memorization } : {};
  const mnemonics: Record<string, string> = {};
  if (isRecord(raw.mnemonics)) {
    for (const [k, v] of Object.entries(raw.mnemonics)) {
      if (typeof v === 'string') mnemonics[k] = v;
    }
  }

  const bestMsBySet: Record<string, number> = {};
  let fudaHistory: unknown[] = [];
  if (isRecord(raw.fudanagashi)) {
    if (isRecord(raw.fudanagashi.bestMsBySet)) {
      for (const [k, v] of Object.entries(raw.fudanagashi.bestMsBySet)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          bestMsBySet[k] = Math.round(v);
        }
      }
    }
    if (Array.isArray(raw.fudanagashi.history)) {
      fudaHistory = [...raw.fudanagashi.history];
    }
  }

  return {
    memorization,
    mnemonics,
    fudanagashi: {
      bestMsBySet,
      history: fudaHistory,
    },
  };
}

function sanitizeProgression(
  rawProg: unknown,
  options: { defaultOnboardingDone: boolean },
): ProfileProgression {
  const defaults = createDefaultProgression();
  if (!isRecord(rawProg)) {
    return { ...defaults, onboardingDone: options.defaultOnboardingDone };
  }

  const unlockStepRaw = toNonNegInt(rawProg.unlockStep, 1);
  const unlockStep = Math.max(1, unlockStepRaw);
  const onboardingDone =
    typeof rawProg.onboardingDone === 'boolean'
      ? rawProg.onboardingDone
      : options.defaultOnboardingDone;

  const completedMissions = Array.isArray(rawProg.completedMissions)
    ? rawProg.completedMissions.filter((m): m is string => typeof m === 'string')
    : [];

  const icons: string[] = [];
  const frames: string[] = [];
  const cardBorders: Record<string, string> = {};
  if (isRecord(rawProg.ownedCosmetics)) {
    if (Array.isArray(rawProg.ownedCosmetics.icons)) {
      icons.push(
        ...rawProg.ownedCosmetics.icons.filter((x): x is string => typeof x === 'string'),
      );
    }
    if (Array.isArray(rawProg.ownedCosmetics.frames)) {
      frames.push(
        ...rawProg.ownedCosmetics.frames.filter((x): x is string => typeof x === 'string'),
      );
    }
    if (isRecord(rawProg.ownedCosmetics.cardBorders)) {
      for (const [k, v] of Object.entries(rawProg.ownedCosmetics.cardBorders)) {
        if (typeof v === 'string') cardBorders[k] = v;
      }
    }
  }

  return {
    xp: toNonNegInt(rawProg.xp, 0),
    unlockedBadges: sanitizeUnlockedBadges(rawProg.unlockedBadges),
    unlockStep,
    onboardingDone,
    points: toNonNegInt(rawProg.points, 0),
    completedMissions,
    ownedCosmetics: { icons, frames, cardBorders },
  };
}

export function migrateLegacyV1OrV2ToV3(
  legacyParsed: unknown,
  options?: { nowIso?: string; navigatorLang?: string },
): AppStorageStateV3 {
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const fallbackLang = detectBrowserLanguage(options?.navigatorLang);

  if (!isRecord(legacyParsed)) {
    return createDefaultAppStateV3({ nowIso, lang: fallbackLang });
  }

  const rawSettings = legacyParsed.settings;
  const rawStats = legacyParsed.stats;
  const matchStats = sanitizeMatchStats(rawStats);
  const hasPlayedBefore = matchStats.totalGames > 0;

  const settings = sanitizeSettings(rawSettings, {
    fallbackLang,
    defaultAllUnlocked: hasPlayedBefore,
  });

  const progression = sanitizeProgression(
    isRecord(rawStats)
      ? {
          xp: rawStats.xp,
          unlockedBadges: rawStats.unlockedBadges,
        }
      : undefined,
    { defaultOnboardingDone: hasPlayedBefore },
  );

  const profile: ProfileData = {
    meta: {
      id: DEFAULT_PROFILE_ID,
      name: translate(settings.lang, 'profile.defaultName', { n: 1 }),
      createdAt: nowIso,
    },
    settings,
    matchStats,
    training: createDefaultTrainingData(),
    progression,
  };

  return {
    schemaVersion: 3,
    activeProfileId: DEFAULT_PROFILE_ID,
    profiles: {
      [DEFAULT_PROFILE_ID]: profile,
    },
  };
}

function sanitizeProfileV3(
  profileId: string,
  rawProfile: unknown,
  options: { nowIso: string; fallbackLang: LanguageCode },
): ProfileData | null {
  if (!isRecord(rawProfile)) return null;

  const matchStats = sanitizeMatchStats(rawProfile.matchStats);
  const hasPlayedBefore = matchStats.totalGames > 0;

  const settings = sanitizeSettings(rawProfile.settings, {
    fallbackLang: options.fallbackLang,
    defaultAllUnlocked: hasPlayedBefore,
  });

  const rawMeta = isRecord(rawProfile.meta) ? rawProfile.meta : {};
  const fallbackName = translate(settings.lang, 'profile.defaultName', { n: 1 });
  const meta: ProfileMeta = {
    id: profileId,
    name: sanitizeProfileName(rawMeta.name, MAX_IMPORT_PROFILE_NAME_LENGTH, fallbackName),
    createdAt:
      typeof rawMeta.createdAt === 'string' && rawMeta.createdAt.length > 0
        ? rawMeta.createdAt
        : options.nowIso,
  };

  const training = sanitizeTrainingData(rawProfile.training);
  const progression = sanitizeProgression(rawProfile.progression, {
    defaultOnboardingDone: hasPlayedBefore,
  });

  return {
    meta,
    settings,
    matchStats,
    training,
    progression,
  };
}

export function parseAndSanitizeV3State(
  rawParsed: unknown,
  options?: { nowIso?: string; navigatorLang?: string },
): AppStorageStateV3 | null {
  if (!isRecord(rawParsed) || rawParsed.schemaVersion !== 3 || !isRecord(rawParsed.profiles)) {
    return null;
  }

  const nowIso = options?.nowIso ?? new Date().toISOString();
  const fallbackLang = detectBrowserLanguage(options?.navigatorLang);

  const allProfiles: Record<string, ProfileData> = {};
  for (const [id, rawProfile] of Object.entries(rawParsed.profiles)) {
    if (!id || id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
    const clean = sanitizeProfileV3(id, rawProfile, { nowIso, fallbackLang });
    if (clean) allProfiles[id] = clean;
  }

  const allEntries = Object.entries(allProfiles);
  if (allEntries.length === 0) {
    return null;
  }

  const requestedActive =
    typeof rawParsed.activeProfileId === 'string' ? rawParsed.activeProfileId : '';

  let selectedEntries = allEntries.slice(0, MAX_PROFILES);
  if (
    requestedActive &&
    Object.prototype.hasOwnProperty.call(allProfiles, requestedActive) &&
    !selectedEntries.some(([id]) => id === requestedActive)
  ) {
    selectedEntries = [
      ...selectedEntries.slice(0, MAX_PROFILES - 1),
      [requestedActive, allProfiles[requestedActive]],
    ];
  }

  const profiles = Object.fromEntries(selectedEntries) as Record<string, ProfileData>;
  const profileIds = Object.keys(profiles);
  const activeProfileId = Object.prototype.hasOwnProperty.call(profiles, requestedActive)
    ? requestedActive
    : profileIds[0];

  return {
    schemaVersion: 3,
    activeProfileId,
    profiles,
  };
}
