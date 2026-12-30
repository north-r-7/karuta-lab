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
  OwnedCosmetics,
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
import { MAX_IMPORT_PROFILE_NAME_LENGTH, MAX_PROFILES } from './migration';

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB
export const BACKUP_FORMAT_ID = 'karuta-lab-backup';

const MAX_NESTING_DEPTH = 16;
const VALID_BADGE_IDS = new Set<string>(BADGES.map((b) => b.id));
const VALID_SKIN_IDS = new Set<string>(SKINS.map((s) => s.id));
const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
const POEM_ID_KEY_REGEX = /^(?:[1-9]|[1-9][0-9]|100)$/;
const INLINE_CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const MULTILINE_CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface AllProfilesBackupEnvelope {
  format: typeof BACKUP_FORMAT_ID;
  schemaVersion: 3;
  scope: 'all';
  exportedAt: string;
  state: AppStorageStateV3;
}

export interface SingleProfileBackupEnvelope {
  format: typeof BACKUP_FORMAT_ID;
  schemaVersion: 3;
  scope: 'single-profile';
  exportedAt: string;
  profile: ProfileData;
}

export type ValidatedBackupPayload =
  | {
      scope: 'all';
      exportedAt: string | null;
      state: AppStorageStateV3;
    }
  | {
      scope: 'single-profile';
      exportedAt: string | null;
      profile: ProfileData;
    };

export type BackupValidationErrorCode =
  | 'EMPTY_FILE'
  | 'FILE_TOO_LARGE'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_FORMAT'
  | 'TOO_MANY_PROFILES'
  | 'SCHEMA_VIOLATION';

export type BackupValidationResult =
  | { ok: true; payload: ValidatedBackupPayload }
  | { ok: false; errorCode: BackupValidationErrorCode; detail: string };

function isPlainObject(val: unknown): val is Record<string, unknown> {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function isIntInRange(val: unknown, min: number, max: number): val is number {
  return (
    typeof val === 'number' &&
    Number.isFinite(val) &&
    Number.isInteger(val) &&
    val >= min &&
    val <= max
  );
}

function isAllowed<T>(val: unknown, allowed: readonly T[]): val is T {
  return allowed.includes(val as T);
}

function isSafeInlineString(val: unknown, minLen: number, maxLen: number): val is string {
  return (
    typeof val === 'string' &&
    val.length >= minLen &&
    val.length <= maxLen &&
    !INLINE_CONTROL_CHAR_REGEX.test(val)
  );
}

function checkStructureSafety(node: unknown, depth = 0): boolean {
  if (depth > MAX_NESTING_DEPTH) return false;
  if (Array.isArray(node)) {
    for (const item of node) {
      if (!checkStructureSafety(item, depth + 1)) return false;
    }
    return true;
  }
  if (typeof node === 'object' && node !== null) {
    if (!isPlainObject(node)) return false;
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_OBJECT_KEYS.has(key)) return false;
      if (!checkStructureSafety(node[key], depth + 1)) return false;
    }
  }
  return true;
}

function validateStrictMeta(
  expectedKey: string | undefined,
  rawMeta: unknown,
): ProfileMeta | null {
  if (!isPlainObject(rawMeta)) return null;
  if (typeof rawMeta.id !== 'string' || !SAFE_ID_REGEX.test(rawMeta.id)) return null;
  if (expectedKey !== undefined && rawMeta.id !== expectedKey) return null;

  if (typeof rawMeta.name !== 'string' || INLINE_CONTROL_CHAR_REGEX.test(rawMeta.name)) {
    return null;
  }
  const trimmedName = rawMeta.name.trim();
  if (trimmedName.length < 1 || trimmedName.length > MAX_IMPORT_PROFILE_NAME_LENGTH) {
    return null;
  }

  if (
    !isSafeInlineString(rawMeta.createdAt, 1, 64) ||
    Number.isNaN(Date.parse(rawMeta.createdAt))
  ) {
    return null;
  }

  return {
    id: rawMeta.id,
    name: trimmedName,
    createdAt: rawMeta.createdAt,
  };
}

function validateStrictSettings(rawSettings: unknown): ProfileSettings | null {
  if (!isPlainObject(rawSettings)) return null;

  if (!isAllowed<FieldCardCount>(rawSettings.cardCount, FIELD_COUNTS)) return null;
  if (!isAllowed<KaraCardCount>(rawSettings.karaCount, KARA_COUNTS)) return null;
  if (rawSettings.cardCount + rawSettings.karaCount > 100) return null;

  if (!isAllowed<SetMode>(rawSettings.setMode, SET_MODES)) return null;
  if (!isAllowed<GoshikiColor>(rawSettings.goshikiColor, GOSHIKI_COLORS)) return null;
  if (!isAllowed<OpponentMode>(rawSettings.opponentMode, OPPONENT_MODES)) return null;
  if (!isIntInRange(rawSettings.partnerPoemId, 1, 100)) return null;
  if (!isAllowed<TempoId>(rawSettings.tempoId, TEMPO_IDS)) return null;

  if (typeof rawSettings.skinId !== 'string' || !VALID_SKIN_IDS.has(rawSettings.skinId)) {
    return null;
  }

  if (
    typeof rawSettings.hiraganaOnly !== 'boolean' ||
    typeof rawSettings.horizontalText !== 'boolean' ||
    typeof rawSettings.showKimariji !== 'boolean' ||
    typeof rawSettings.showCardHint !== 'boolean' ||
    typeof rawSettings.voiceOn !== 'boolean' ||
    typeof rawSettings.soundOn !== 'boolean' ||
    typeof rawSettings.allUnlocked !== 'boolean'
  ) {
    return null;
  }

  if (rawSettings.lang !== 'ja' && rawSettings.lang !== 'en') return null;
  if (rawSettings.cardStyle !== 'modern' && rawSettings.cardStyle !== 'ogura') return null;

  return {
    cardCount: rawSettings.cardCount,
    karaCount: rawSettings.karaCount,
    setMode: rawSettings.setMode,
    goshikiColor: rawSettings.goshikiColor,
    opponentMode: rawSettings.opponentMode,
    partnerPoemId: rawSettings.partnerPoemId,
    tempoId: rawSettings.tempoId,
    skinId: rawSettings.skinId as SkinId,
    hiraganaOnly: rawSettings.hiraganaOnly,
    horizontalText: rawSettings.horizontalText,
    showKimariji: rawSettings.showKimariji,
    showCardHint: rawSettings.showCardHint,
    voiceOn: rawSettings.voiceOn,
    soundOn: rawSettings.soundOn,
    lang: rawSettings.lang as LanguageCode,
    cardStyle: rawSettings.cardStyle as CardStyleId,
    allUnlocked: rawSettings.allUnlocked,
  };
}

function validateStrictHistoryEntry(raw: unknown): MatchHistoryEntry | null {
  if (!isPlainObject(raw)) return null;
  if (!isSafeInlineString(raw.date, 0, 40)) return null;
  if (!isIntInRange(raw.cardCount, 1, 100)) return null;
  if (!isIntInRange(raw.karaCount, 0, 100)) return null;
  if (!isIntInRange(raw.acc, 0, 100)) return null;
  if (!isIntInRange(raw.avgMs, 0, 600_000)) return null;
  if (!isIntInRange(raw.otetsuki, 0, 10_000)) return null;
  if (raw.assistUsed !== undefined && typeof raw.assistUsed !== 'boolean') return null;

  const entry: MatchHistoryEntry = {
    date: raw.date,
    cardCount: raw.cardCount,
    karaCount: raw.karaCount,
    acc: raw.acc,
    avgMs: raw.avgMs,
    otetsuki: raw.otetsuki,
  };
  if (typeof raw.assistUsed === 'boolean') {
    entry.assistUsed = raw.assistUsed;
  }
  return entry;
}

function validateStrictMatchStats(rawStats: unknown): ProfileMatchStats | null {
  if (!isPlainObject(rawStats)) return null;

  if (
    !isIntInRange(rawStats.totalGames, 0, 1_000_000) ||
    !isIntInRange(rawStats.totalRounds, 0, 100_000_000) ||
    !isIntInRange(rawStats.totalTaken, 0, 100_000_000) ||
    !isIntInRange(rawStats.totalOtetsuki, 0, 100_000_000) ||
    !isIntInRange(rawStats.totalKaraAvoided, 0, 100_000_000)
  ) {
    return null;
  }

  if (rawStats.fastestMs !== null && !isIntInRange(rawStats.fastestMs, 1, 600_000)) {
    return null;
  }

  if (!Array.isArray(rawStats.history) || rawStats.history.length > 100) {
    return null;
  }
  const history: MatchHistoryEntry[] = [];
  for (const item of rawStats.history) {
    const cleanEntry = validateStrictHistoryEntry(item);
    if (!cleanEntry) return null;
    history.push(cleanEntry);
  }

  if (!isPlainObject(rawStats.perPoem)) return null;
  const perPoem: Record<number, PoemStat> = {};
  for (const [key, val] of Object.entries(rawStats.perPoem)) {
    if (!POEM_ID_KEY_REGEX.test(key) || !isPlainObject(val)) return null;
    if (
      !isIntInRange(val.seen, 0, 1_000_000) ||
      !isIntInRange(val.taken, 0, 1_000_000) ||
      !isIntInRange(val.otetsuki, 0, 1_000_000) ||
      !isIntInRange(val.totalMs, 0, 1_000_000_000) ||
      (val.fastestMs !== null && !isIntInRange(val.fastestMs, 1, 600_000))
    ) {
      return null;
    }
    perPoem[Number(key)] = {
      seen: val.seen,
      taken: val.taken,
      otetsuki: val.otetsuki,
      totalMs: val.totalMs,
      fastestMs: val.fastestMs,
    };
  }

  return {
    totalGames: rawStats.totalGames,
    totalRounds: rawStats.totalRounds,
    totalTaken: rawStats.totalTaken,
    totalOtetsuki: rawStats.totalOtetsuki,
    totalKaraAvoided: rawStats.totalKaraAvoided,
    fastestMs: rawStats.fastestMs,
    history: history.slice(-30),
    perPoem,
  };
}

function validateStrictTrainingData(rawTraining: unknown): ProfileTrainingData | null {
  if (!isPlainObject(rawTraining)) return null;

  if (
    !isPlainObject(rawTraining.memorization) ||
    Object.keys(rawTraining.memorization).length > 500
  ) {
    return null;
  }

  if (!isPlainObject(rawTraining.mnemonics) || Object.keys(rawTraining.mnemonics).length > 200) {
    return null;
  }
  const mnemonics: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawTraining.mnemonics)) {
    if (!isSafeInlineString(k, 1, 32)) return null;
    if (typeof v !== 'string' || v.length > 500 || MULTILINE_CONTROL_CHAR_REGEX.test(v)) {
      return null;
    }
    mnemonics[k] = v;
  }

  if (!isPlainObject(rawTraining.fudanagashi)) return null;
  const rawFuda = rawTraining.fudanagashi;
  if (!isPlainObject(rawFuda.bestMsBySet) || Object.keys(rawFuda.bestMsBySet).length > 50) {
    return null;
  }
  const bestMsBySet: Record<string, number> = {};
  for (const [setKey, msVal] of Object.entries(rawFuda.bestMsBySet)) {
    if (!isSafeInlineString(setKey, 1, 64) || !isIntInRange(msVal, 1, 36_000_000)) {
      return null;
    }
    bestMsBySet[setKey] = msVal;
  }

  if (!Array.isArray(rawFuda.history) || rawFuda.history.length > 200) {
    return null;
  }

  return {
    memorization: { ...rawTraining.memorization },
    mnemonics,
    fudanagashi: {
      bestMsBySet,
      history: [...rawFuda.history],
    },
  };
}

function validateStrictProgression(rawProg: unknown): ProfileProgression | null {
  if (!isPlainObject(rawProg)) return null;

  if (!isIntInRange(rawProg.xp, 0, 100_000_000)) return null;
  if (!isIntInRange(rawProg.unlockStep, 1, 20)) return null;
  if (typeof rawProg.onboardingDone !== 'boolean') return null;
  if (!isIntInRange(rawProg.points, 0, 100_000_000)) return null;

  if (!Array.isArray(rawProg.unlockedBadges) || rawProg.unlockedBadges.length > 50) {
    return null;
  }
  const badgeSet = new Set<BadgeId>();
  for (const b of rawProg.unlockedBadges) {
    if (typeof b !== 'string' || !VALID_BADGE_IDS.has(b)) return null;
    badgeSet.add(b as BadgeId);
  }

  if (!Array.isArray(rawProg.completedMissions) || rawProg.completedMissions.length > 500) {
    return null;
  }
  const completedMissions: string[] = [];
  for (const m of rawProg.completedMissions) {
    if (!isSafeInlineString(m, 1, 64)) return null;
    completedMissions.push(m);
  }

  if (!isPlainObject(rawProg.ownedCosmetics)) return null;
  const rawCosmetics = rawProg.ownedCosmetics;
  if (
    !Array.isArray(rawCosmetics.icons) ||
    rawCosmetics.icons.length > 500 ||
    !Array.isArray(rawCosmetics.frames) ||
    rawCosmetics.frames.length > 500 ||
    !isPlainObject(rawCosmetics.cardBorders) ||
    Object.keys(rawCosmetics.cardBorders).length > 500
  ) {
    return null;
  }

  const icons: string[] = [];
  for (const icon of rawCosmetics.icons) {
    if (!isSafeInlineString(icon, 1, 64)) return null;
    icons.push(icon);
  }

  const frames: string[] = [];
  for (const frame of rawCosmetics.frames) {
    if (!isSafeInlineString(frame, 1, 64)) return null;
    frames.push(frame);
  }

  const cardBorders: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawCosmetics.cardBorders)) {
    if (!isSafeInlineString(k, 1, 64) || !isSafeInlineString(v, 1, 64)) return null;
    cardBorders[k] = v;
  }

  const ownedCosmetics: OwnedCosmetics = { icons, frames, cardBorders };

  return {
    xp: rawProg.xp,
    unlockedBadges: Array.from(badgeSet),
    unlockStep: rawProg.unlockStep,
    onboardingDone: rawProg.onboardingDone,
    points: rawProg.points,
    completedMissions,
    ownedCosmetics,
  };
}

function validateStrictProfile(
  expectedKey: string | undefined,
  rawProfile: unknown,
): ProfileData | null {
  if (!isPlainObject(rawProfile)) return null;

  const meta = validateStrictMeta(expectedKey, rawProfile.meta);
  if (!meta) return null;

  const settings = validateStrictSettings(rawProfile.settings);
  if (!settings) return null;

  const matchStats = validateStrictMatchStats(rawProfile.matchStats);
  if (!matchStats) return null;

  const training = validateStrictTrainingData(rawProfile.training);
  if (!training) return null;

  const progression = validateStrictProgression(rawProfile.progression);
  if (!progression) return null;

  return {
    meta,
    settings,
    matchStats,
    training,
    progression,
  };
}

function validateStrictV3State(
  rawState: unknown,
):
  | { ok: true; state: AppStorageStateV3 }
  | { ok: false; errorCode: BackupValidationErrorCode; detail: string } {
  if (!isPlainObject(rawState) || rawState.schemaVersion !== 3) {
    return { ok: false, errorCode: 'UNSUPPORTED_FORMAT', detail: 'Invalid schemaVersion' };
  }
  if (!isPlainObject(rawState.profiles)) {
    return { ok: false, errorCode: 'SCHEMA_VIOLATION', detail: 'Missing profiles map' };
  }

  const entries = Object.entries(rawState.profiles);
  if (entries.length === 0) {
    return { ok: false, errorCode: 'SCHEMA_VIOLATION', detail: 'No profiles in backup' };
  }
  if (entries.length > MAX_PROFILES) {
    return {
      ok: false,
      errorCode: 'TOO_MANY_PROFILES',
      detail: `Backup contains more than ${MAX_PROFILES} profiles`,
    };
  }

  const profiles: Record<string, ProfileData> = {};
  for (const [id, rawProf] of entries) {
    if (!SAFE_ID_REGEX.test(id)) {
      return { ok: false, errorCode: 'SCHEMA_VIOLATION', detail: `Invalid profile key: ${id}` };
    }
    const cleanProf = validateStrictProfile(id, rawProf);
    if (!cleanProf) {
      return {
        ok: false,
        errorCode: 'SCHEMA_VIOLATION',
        detail: `Profile "${id}" failed schema validation`,
      };
    }
    profiles[id] = cleanProf;
  }

  if (
    typeof rawState.activeProfileId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(profiles, rawState.activeProfileId)
  ) {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      detail: 'activeProfileId does not match any profile in profiles',
    };
  }

  return {
    ok: true,
    state: {
      schemaVersion: 3,
      activeProfileId: rawState.activeProfileId,
      profiles,
    },
  };
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, errorCode: 'EMPTY_FILE', detail: 'Backup file is empty' };
  }

  const byteLen = new TextEncoder().encode(rawText).byteLength;
  if (byteLen > MAX_BACKUP_BYTES) {
    return { ok: false, errorCode: 'FILE_TOO_LARGE', detail: 'Backup file exceeds 2MB limit' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, errorCode: 'INVALID_JSON', detail: 'Malformed JSON syntax' };
  }

  if (!isPlainObject(parsed) || !checkStructureSafety(parsed)) {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      detail: 'Unsafe or non-object root JSON structure',
    };
  }

  // Case 1: Official karuta-lab-backup envelope
  if (parsed.format !== undefined) {
    if (parsed.format !== BACKUP_FORMAT_ID || parsed.schemaVersion !== 3) {
      return {
        ok: false,
        errorCode: 'UNSUPPORTED_FORMAT',
        detail: 'Unsupported backup format or schemaVersion',
      };
    }

    if (
      !isSafeInlineString(parsed.exportedAt, 1, 64) ||
      Number.isNaN(Date.parse(parsed.exportedAt))
    ) {
      return {
        ok: false,
        errorCode: 'SCHEMA_VIOLATION',
        detail: 'Invalid exportedAt timestamp',
      };
    }

    if (parsed.scope === 'all') {
      const stateCheck = validateStrictV3State(parsed.state);
      if (!stateCheck.ok) return stateCheck;
      return {
        ok: true,
        payload: {
          scope: 'all',
          exportedAt: parsed.exportedAt,
          state: stateCheck.state,
        },
      };
    }

    if (parsed.scope === 'single-profile') {
      const cleanProf = validateStrictProfile(undefined, parsed.profile);
      if (!cleanProf) {
        return {
          ok: false,
          errorCode: 'SCHEMA_VIOLATION',
          detail: 'Single profile backup failed schema validation',
        };
      }
      return {
        ok: true,
        payload: {
          scope: 'single-profile',
          exportedAt: parsed.exportedAt,
          profile: cleanProf,
        },
      };
    }

    return {
      ok: false,
      errorCode: 'UNSUPPORTED_FORMAT',
      detail: 'Unknown backup scope',
    };
  }

  // Case 2: Raw AppStorageStateV3 JSON
  if ('schemaVersion' in parsed && 'profiles' in parsed) {
    const stateCheck = validateStrictV3State(parsed);
    if (!stateCheck.ok) return stateCheck;
    return {
      ok: true,
      payload: {
        scope: 'all',
        exportedAt: null,
        state: stateCheck.state,
      },
    };
  }

  return {
    ok: false,
    errorCode: 'UNSUPPORTED_FORMAT',
    detail: 'Not a recognized KARUTA LAB v3 backup file',
  };
}

export function serializeAllProfilesBackup(
  state: AppStorageStateV3,
  exportedAt = new Date().toISOString(),
): string {
  const envelope: AllProfilesBackupEnvelope = {
    format: BACKUP_FORMAT_ID,
    schemaVersion: 3,
    scope: 'all',
    exportedAt,
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function serializeSingleProfileBackup(
  profile: ProfileData,
  exportedAt = new Date().toISOString(),
): string {
  const envelope: SingleProfileBackupEnvelope = {
    format: BACKUP_FORMAT_ID,
    schemaVersion: 3,
    scope: 'single-profile',
    exportedAt,
    profile,
  };
  return JSON.stringify(envelope, null, 2);
}

export function buildBackupFilename(
  scope: 'all' | 'single-profile',
  profileName?: string,
  now = new Date(),
): string {
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const datePart = `${yyyy}${mm}${dd}`;

  if (scope === 'all') {
    return `karuta_lab_backup_all_${datePart}.json`;
  }

  const safeName = (profileName ?? 'profile')
    .replace(/[\\/:*?"<>|\u0000-\u001F\u007F\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);

  return `karuta_lab_profile_${safeName || 'profile'}_${datePart}.json`;
}
