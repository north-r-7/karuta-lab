import rawPoems from '../../data/poems.json';
import type {
  BadgeId,
  FieldCardCount,
  GoshikiColor,
  KaraCardCount,
  OpponentMode,
  Poem,
  PoetClassId,
  RankId,
  SetMode,
  SkinId,
  TempoId,
} from '../types/models';

export const POEMS: readonly Poem[] = rawPoems as Poem[];
export const FEATURED_POEMS: readonly Poem[] = POEMS.filter((p) => p.hasArt);

export const FIELD_COUNTS: readonly FieldCardCount[] = [5, 10, 20, 30, 50, 100];
export const KARA_COUNTS: readonly KaraCardCount[] = [0, 5, 10, 20, 30, 50];
export const SET_MODES: readonly SetMode[] = ['featured', 'random', 'goshiki', 'kimariji12', 'weak'];
export const GOSHIKI_COLORS: readonly GoshikiColor[] = ['blue', 'pink', 'yellow', 'green', 'orange'];
export const OPPONENT_MODES: readonly OpponentMode[] = ['solo', 'easy', 'normal', 'hard', 'master'];
export const TEMPO_IDS: readonly TempoId[] = ['slow', 'normal', 'pro', 'fast'];
export const POET_CLASSES: readonly PoetClassId[] = ['emperor', 'grace', 'elegance', 'sage', 'solitary'];

export interface TempoConfig {
  id: TempoId;
  rate: number;
  pitch: number;
  charMs: number;
}

export const TEMPOS: Record<TempoId, TempoConfig> = {
  slow: { id: 'slow', rate: 0.8, pitch: 1.08, charMs: 195 },
  normal: { id: 'normal', rate: 0.96, pitch: 1.02, charMs: 145 },
  pro: { id: 'pro', rate: 1.06, pitch: 0.98, charMs: 125 },
  fast: { id: 'fast', rate: 1.2, pitch: 1.0, charMs: 105 },
};

export interface SkinDefinition {
  id: SkinId;
  swatch: readonly [string, string, string];
}

export const SKINS: readonly SkinDefinition[] = [
  { id: 'tatami', swatch: ['#1b6b45', '#f3f0e6', '#c2410c'] },
  { id: 'sakura', swatch: ['#db2777', '#fdf2f6', '#b45309'] },
  { id: 'cyber', swatch: ['#06b6d4', '#0b1020', '#f472b6'] },
  { id: 'pastel', swatch: ['#f97316', '#fffbeb', '#0d9488'] },
];

export type BadgeIconName =
  | 'flag'
  | 'zap'
  | 'flame'
  | 'sparkles'
  | 'crown'
  | 'shield'
  | 'star'
  | 'award'
  | 'layers'
  | 'trophy';

export interface BadgeDefinition {
  id: BadgeId;
  icon: BadgeIconName;
}

export const BADGES: readonly BadgeDefinition[] = [
  { id: 'first_game', icon: 'flag' },
  { id: 'speed_1s', icon: 'zap' },
  { id: 'speed_05s', icon: 'flame' },
  { id: 'combo_5', icon: 'sparkles' },
  { id: 'combo_10', icon: 'crown' },
  { id: 'kara_5', icon: 'shield' },
  { id: 'perfect_game', icon: 'star' },
  { id: 'kimariji1_master', icon: 'award' },
  { id: 'cards_50', icon: 'layers' },
  { id: 'total_100', icon: 'trophy' },
];

export interface RankDefinition {
  id: RankId;
  minXp: number;
}

export const RANKS: readonly RankDefinition[] = [
  { id: 'apprentice', minXp: 0 },
  { id: 'kyu5', minXp: 120 },
  { id: 'kyu3', minXp: 300 },
  { id: 'dan1', minXp: 600 },
  { id: 'dan3', minXp: 1100 },
  { id: 'dan5', minXp: 1800 },
  { id: 'dan8', minXp: 2800 },
  { id: 'master', minXp: 4200 },
];

export function getPoemById(id: number): Poem | undefined {
  return POEMS.find((p) => p.id === id);
}

export function getPartnerPoem(partnerPoemId: number): Poem {
  return getPoemById(partnerPoemId) ?? FEATURED_POEMS[0] ?? POEMS[0];
}

export function resolveAssetUrl(relativePath: string): string {
  if (!relativePath) return '';
  if (/^(https?:|data:|blob:)/.test(relativePath)) return relativePath;
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedRel = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedRel}`;
}
