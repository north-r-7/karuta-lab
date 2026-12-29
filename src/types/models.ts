export type PoetClassId = 'emperor' | 'grace' | 'elegance' | 'sage' | 'solitary';
export type RarityId = 'SSR' | 'SR' | 'R';
export type GoshikiColor = 'blue' | 'pink' | 'yellow' | 'green' | 'orange';
export type SkinId = 'tatami' | 'sakura' | 'cyber' | 'pastel';
export type TempoId = 'slow' | 'normal' | 'pro' | 'fast';
export type SetMode = 'featured' | 'random' | 'goshiki' | 'kimariji12' | 'weak';
export type OpponentMode = 'solo' | 'easy' | 'normal' | 'hard' | 'master';
export type FieldCardCount = 5 | 10 | 20 | 30 | 50 | 100;
export type KaraCardCount = 0 | 5 | 10 | 20 | 30 | 50;
export type LanguageCode = 'ja' | 'en';
export type CardStyleId = 'modern' | 'ogura';
export type PrimaryTabId = 'home' | 'train' | 'stats' | 'zukan';
export type TabId = PrimaryTabId;
export type ViewId = PrimaryTabId | 'settings' | 'arena';

export type BadgeId =
  | 'first_game'
  | 'speed_1s'
  | 'speed_05s'
  | 'combo_5'
  | 'combo_10'
  | 'kara_5'
  | 'perfect_game'
  | 'kimariji1_master'
  | 'cards_50'
  | 'total_100';

export type RankId =
  | 'apprentice'
  | 'kyu5'
  | 'kyu3'
  | 'dan1'
  | 'dan3'
  | 'dan5'
  | 'dan8'
  | 'master';

export type PoemGradeId = 'S' | 'A' | 'B' | 'C' | 'none';

export interface Poem {
  id: number;
  kami: string;
  kamiKana: string;
  kamiRead: string;
  shimo: string;
  shimoKana: string;
  shimoRead: string;
  author: string;
  kimariji: string;
  kimarijiLen: 1 | 2 | 3 | 4 | 5 | 6;
  color: GoshikiColor;
  meaning: string;
  rarity: RarityId;
  poetClass: PoetClassId;
  epithet: string;
  quote: string;
  hasArt: boolean;
  art: string;
}

export interface ProfileMeta {
  id: string;
  name: string;
  createdAt: string;
}

export interface ProfileSettings {
  cardCount: FieldCardCount;
  karaCount: KaraCardCount;
  setMode: SetMode;
  goshikiColor: GoshikiColor;
  opponentMode: OpponentMode;
  partnerPoemId: number;
  tempoId: TempoId;
  skinId: SkinId;
  hiraganaOnly: boolean;
  horizontalText: boolean;
  showKimariji: boolean;
  showCardHint: boolean;
  voiceOn: boolean;
  soundOn: boolean;
  lang: LanguageCode;
  cardStyle: CardStyleId;
  allUnlocked: boolean;
}

export interface PoemStat {
  seen: number;
  taken: number;
  otetsuki: number;
  totalMs: number;
  fastestMs: number | null;
}

export interface MatchHistoryEntry {
  date: string;
  cardCount: number;
  karaCount: number;
  acc: number;
  avgMs: number;
  otetsuki: number;
  assistUsed?: boolean;
}

export interface ProfileMatchStats {
  totalGames: number;
  totalRounds: number;
  totalTaken: number;
  totalOtetsuki: number;
  totalKaraAvoided: number;
  fastestMs: number | null;
  history: MatchHistoryEntry[];
  perPoem: Record<number, PoemStat>;
}

export interface ProfileTrainingData {
  memorization: Record<string, unknown>;
  mnemonics: Record<string, string>;
  fudanagashi: {
    bestMsBySet: Record<string, number>;
    history: unknown[];
  };
}

export interface OwnedCosmetics {
  icons: string[];
  frames: string[];
  cardBorders: Record<string, string>;
}

export interface ProfileProgression {
  xp: number;
  unlockedBadges: BadgeId[];
  unlockStep: number;
  onboardingDone: boolean;
  points: number;
  completedMissions: string[];
  ownedCosmetics: OwnedCosmetics;
}

export interface ProfileData {
  meta: ProfileMeta;
  settings: ProfileSettings;
  matchStats: ProfileMatchStats;
  training: ProfileTrainingData;
  progression: ProfileProgression;
}

export interface AppStorageStateV3 {
  schemaVersion: 3;
  activeProfileId: string;
  profiles: Record<string, ProfileData>;
}

export interface FieldCardState {
  poem: Poem;
  takenBy: 'player' | 'cpu' | null;
}
