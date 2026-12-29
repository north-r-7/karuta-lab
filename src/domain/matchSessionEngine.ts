import { getPartnerPoem, POEMS, TEMPOS, type BadgeDefinition } from '../data/poems';
import { translate } from '../i18n';
import type {
  FieldCardState,
  OpponentMode,
  Poem,
  PoemStat,
  ProfileData,
  ProfileSettings,
} from '../types/models';
import { selectGamePoems, type RandomFn } from './deckBuilder';
import { createOpponentProvider, type OpponentProvider } from './opponentProvider';
import { calculateMatchXp, evaluateNewBadges } from './progression';

export type SfxType = 'slap' | 'error' | 'pass' | 'cpu' | 'start';

export interface PoetCutinState {
  poem: Poem;
  reactionMs: number;
  isFirstTime: boolean;
  nonce: number;
}

export interface FeedbackBannerState {
  text: string;
  tag: string;
}

export interface ReactionBadgeState {
  reactionMs: number;
  combo: number;
}

export interface MatchResultSummary {
  opponentMode: OpponentMode;
  playerTaken: number;
  cpuTaken: number;
  totalField: number;
  acc: number;
  avgMs: number | null;
  otetsukiCount: number;
  karaAvoided: number;
  gainedXp: number;
  newlyUnlocked: BadgeDefinition[];
  assistUsed: boolean;
  partnerPoem: Poem;
}

export interface MatchViewSnapshot {
  active: boolean;
  fieldCards: FieldCardState[];
  remainField: number;
  remainDeck: number;
  playerTaken: number;
  cpuTaken: number;
  combo: number;
  otetsukiCount: number;
  karaAvoided: number;
  currentPoem: Poem | null;
  isKara: boolean;
  roundDone: boolean;
  shownReadingText: string | null;
  kimarijiLen: number;
  readProgressPct: number;
  readerComment: string;
  reactionBadge: ReactionBadgeState | null;
  cutin: PoetCutinState | null;
  feedback: FeedbackBannerState | null;
  poppingCardId: number | null;
  shakingCard: { poemId: number; nonce: number } | null;
  result: MatchResultSummary | null;
}

export interface MatchEngineCallbacks {
  onSnapshotChange: (snapshot: MatchViewSnapshot) => void;
  onPlaySfx?: (type: SfxType) => void;
  onSpeakPoem?: (text: string) => void;
  onStopSpeech?: () => void;
  onMatchFinished?: (updatedProfile: ProfileData, result: MatchResultSummary) => void;
}

export interface MatchEngineOptions {
  poems?: readonly Poem[];
  nowMs?: () => number;
  wallClock?: () => Date;
  rng?: RandomFn;
}

function clonePerPoem(source: Readonly<Record<number, PoemStat>>): Record<number, PoemStat> {
  const copy: Record<number, PoemStat> = {};
  for (const [key, stat] of Object.entries(source)) {
    const id = Number(key);
    if (stat) copy[id] = { ...stat };
  }
  return copy;
}

function formatHistoryDate(d: Date): string {
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${month}/${day} ${hours}:${mins}`;
}

export function isAssistSettingEnabled(
  settings: Pick<ProfileSettings, 'showKimariji' | 'showCardHint'>,
): boolean {
  // Per REQUIREMENTS.md §2.3: only showKimariji and showCardHint count toward assistUsed.
  // hiraganaOnly and horizontalText are display/typesetting preferences and excluded.
  return Boolean(settings.showKimariji || settings.showCardHint);
}

export class MatchSessionEngine {
  private readonly poems: readonly Poem[];
  private readonly nowMs: () => number;
  private readonly wallClock: () => Date;
  private readonly rng: RandomFn;
  private callbacks: MatchEngineCallbacks;

  private active = false;
  private baseProfile: ProfileData | null = null;
  private liveSettings: ProfileSettings | null = null;
  private workingPerPoem: Record<number, PoemStat> = {};
  private opponentProvider: OpponentProvider | null = null;

  private deck: Poem[] = [];
  private deckIndex = 0;
  private fieldCards: FieldCardState[] = [];
  private currentPoem: Poem | null = null;
  private isKara = false;
  private roundDone = false;

  private readTimer: ReturnType<typeof setInterval> | null = null;
  private nextTimer: ReturnType<typeof setTimeout> | null = null;

  private readCharPos = 0;
  private roundStartMs = 0;
  private kimarijiPassedMs = 0;

  private playerTaken = 0;
  private cpuTaken = 0;
  private otetsukiCount = 0;
  private karaAvoided = 0;
  private combo = 0;
  private maxCombo = 0;
  private roundReactionList: number[] = [];
  private sessionHadOtetsuki = false;
  private sessionAssistUsed = false;

  private shownReadingText: string | null = null;
  private readProgressPct = 0;
  private readerComment = '';
  private reactionBadge: ReactionBadgeState | null = null;
  private cutin: PoetCutinState | null = null;
  private feedback: FeedbackBannerState | null = null;
  private poppingCardId: number | null = null;
  private shakingCard: { poemId: number; nonce: number } | null = null;
  private result: MatchResultSummary | null = null;
  private eventNonce = 0;

  constructor(callbacks: MatchEngineCallbacks, options?: MatchEngineOptions) {
    this.callbacks = callbacks;
    this.poems = options?.poems ?? POEMS;
    this.nowMs = options?.nowMs ?? (() => performance.now());
    this.wallClock = options?.wallClock ?? (() => new Date());
    this.rng = options?.rng ?? Math.random;
  }

  setCallbacks(callbacks: MatchEngineCallbacks): void {
    this.callbacks = callbacks;
  }

  isActive(): boolean {
    return this.active;
  }

  getSnapshot(): MatchViewSnapshot {
    const remainField = this.fieldCards.filter((fc) => !fc.takenBy).length;
    const remainDeck = Math.max(0, this.deck.length - this.deckIndex);
    return {
      active: this.active,
      fieldCards: this.fieldCards.map((fc) => ({ ...fc })),
      remainField,
      remainDeck,
      playerTaken: this.playerTaken,
      cpuTaken: this.cpuTaken,
      combo: this.combo,
      otetsukiCount: this.otetsukiCount,
      karaAvoided: this.karaAvoided,
      currentPoem: this.currentPoem,
      isKara: this.isKara,
      roundDone: this.roundDone,
      shownReadingText: this.shownReadingText,
      kimarijiLen: this.currentPoem?.kimarijiLen ?? 1,
      readProgressPct: this.readProgressPct,
      readerComment: this.readerComment,
      reactionBadge: this.reactionBadge ? { ...this.reactionBadge } : null,
      cutin: this.cutin ? { ...this.cutin } : null,
      feedback: this.feedback ? { ...this.feedback } : null,
      poppingCardId: this.poppingCardId,
      shakingCard: this.shakingCard ? { ...this.shakingCard } : null,
      result: this.result,
    };
  }

  private emit(): void {
    this.callbacks.onSnapshotChange(this.getSnapshot());
  }

  private stopTimers(): void {
    if (this.readTimer !== null) {
      clearInterval(this.readTimer);
      this.readTimer = null;
    }
    if (this.nextTimer !== null) {
      clearTimeout(this.nextTimer);
      this.nextTimer = null;
    }
    this.opponentProvider?.cancelPendingAction();
  }

  private ensureWorkingPoemStat(poemId: number): PoemStat {
    if (!this.workingPerPoem[poemId]) {
      this.workingPerPoem[poemId] = {
        seen: 0,
        taken: 0,
        otetsuki: 0,
        totalMs: 0,
        fastestMs: null,
      };
    }
    return this.workingPerPoem[poemId];
  }

  syncSettings(nextSettings: ProfileSettings): void {
    this.liveSettings = { ...nextSettings };
    if (this.active && isAssistSettingEnabled(nextSettings)) {
      this.sessionAssistUsed = true;
    }
  }

  startNewGame(profile: ProfileData): void {
    this.stopTimers();
    this.opponentProvider?.dispose();
    this.callbacks.onStopSpeech?.();
    this.callbacks.onPlaySfx?.('start');

    this.baseProfile = profile;
    this.liveSettings = { ...profile.settings };
    this.workingPerPoem = clonePerPoem(profile.matchStats.perPoem);
    this.opponentProvider = createOpponentProvider(profile.settings.opponentMode, this.rng);

    const { fieldPoems, readingDeck } = selectGamePoems(
      this.poems,
      profile.settings,
      profile.matchStats.perPoem,
      this.rng,
    );

    this.active = true;
    this.deck = readingDeck;
    this.deckIndex = 0;
    this.fieldCards = fieldPoems.map((poem) => ({ poem, takenBy: null }));
    this.currentPoem = null;
    this.isKara = false;
    this.roundDone = false;

    this.playerTaken = 0;
    this.cpuTaken = 0;
    this.otetsukiCount = 0;
    this.karaAvoided = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.roundReactionList = [];
    this.sessionHadOtetsuki = false;
    this.sessionAssistUsed = isAssistSettingEnabled(profile.settings);

    const partner = getPartnerPoem(profile.settings.partnerPoemId);
    this.shownReadingText = null;
    this.readProgressPct = 0;
    this.readerComment = `「${partner.quote}」`;
    this.reactionBadge = null;
    this.cutin = null;
    this.feedback = null;
    this.poppingCardId = null;
    this.shakingCard = null;
    this.result = null;

    this.emit();

    this.nextTimer = setTimeout(() => {
      this.nextTimer = null;
      this.startNextRound();
    }, 850);
  }

  abortGame(): void {
    this.stopTimers();
    this.opponentProvider?.dispose();
    this.opponentProvider = null;
    this.callbacks.onStopSpeech?.();
    this.active = false;
    this.poppingCardId = null;
    this.shakingCard = null;
    this.emit();
  }

  dispose(): void {
    this.stopTimers();
    this.opponentProvider?.dispose();
    this.opponentProvider = null;
    this.callbacks.onStopSpeech?.();
    this.active = false;
  }

  rereadCurrentPoem(): void {
    if (!this.active || !this.currentPoem) return;
    this.callbacks.onSpeakPoem?.(`${this.currentPoem.kamiRead}　${this.currentPoem.shimoRead}`);
  }

  private startNextRound(): void {
    if (!this.active) return;

    this.poppingCardId = null;
    this.shakingCard = null;

    const remainField = this.fieldCards.filter((fc) => !fc.takenBy).length;
    if (remainField === 0 || this.deckIndex >= this.deck.length) {
      this.finishGame();
      return;
    }

    this.stopTimers();
    const poem = this.deck[this.deckIndex];
    this.deckIndex++;
    this.currentPoem = poem;
    this.isKara = !this.fieldCards.some((fc) => fc.poem.id === poem.id && !fc.takenBy);
    this.roundDone = false;
    this.readCharPos = 0;
    this.roundStartMs = this.nowMs();
    this.kimarijiPassedMs = 0;

    if (!this.isKara) {
      this.ensureWorkingPoemStat(poem.id).seen++;
    }

    this.reactionBadge = null;
    this.shownReadingText = '';
    this.readProgressPct = 0;
    this.emit();

    const tempoId = this.liveSettings?.tempoId ?? 'normal';
    const tempo = TEMPOS[tempoId] ?? TEMPOS.normal;

    this.callbacks.onSpeakPoem?.(`${poem.kamiRead}　${poem.shimoRead}`);

    const chars = Array.from(poem.kamiRead);
    const kLen = poem.kimarijiLen;

    this.readTimer = setInterval(() => {
      if (!this.active || this.roundDone) {
        if (this.readTimer !== null) {
          clearInterval(this.readTimer);
          this.readTimer = null;
        }
        return;
      }

      this.readCharPos++;
      this.shownReadingText = chars.slice(0, this.readCharPos).join('');

      if (this.readCharPos === kLen && this.kimarijiPassedMs === 0) {
        this.kimarijiPassedMs = this.nowMs();
        this.opponentProvider?.onKimarijiReached(
          { poem, isKara: this.isKara },
          () => this.handleOpponentTake(),
        );
      }

      this.readProgressPct = Math.min(
        100,
        Math.round((this.readCharPos / chars.length) * 100),
      );
      this.emit();

      if (this.readCharPos >= chars.length) {
        if (this.readTimer !== null) {
          clearInterval(this.readTimer);
          this.readTimer = null;
        }
        if (this.isKara) {
          this.nextTimer = setTimeout(() => {
            this.nextTimer = null;
            if (this.active && !this.roundDone && this.isKara) {
              this.resolveKaraPass(false);
            }
          }, 1500);
        }
      }
    }, tempo.charMs);
  }

  private handleOpponentTake(): void {
    if (!this.active || this.roundDone || this.isKara || !this.currentPoem) return;

    this.roundDone = true;
    this.stopTimers();
    this.callbacks.onStopSpeech?.();
    this.callbacks.onPlaySfx?.('cpu');

    const lang = this.liveSettings?.lang ?? 'ja';
    const poem = this.currentPoem;
    const fc = this.fieldCards.find((c) => c.poem.id === poem.id);
    if (fc) fc.takenBy = 'cpu';

    this.cpuTaken++;
    this.combo = 0;
    this.cutin = null;
    this.readerComment = translate(lang, 'play.cpu.comment', { author: poem.author });
    this.feedback = {
      text: translate(lang, 'play.cpu.feedback', {
        shimo: poem.shimo,
        author: poem.author,
        kimariji: poem.kimariji,
      }),
      tag: translate(lang, 'play.cpu.tag'),
    };

    this.emit();

    this.nextTimer = setTimeout(() => {
      this.nextTimer = null;
      this.startNextRound();
    }, 1450);
  }

  handleCardTap(poemId: number, nativeEventTimestampMs?: number): void {
    if (!this.active || this.roundDone || !this.currentPoem) return;

    const fc = this.fieldCards.find((c) => c.poem.id === poemId);
    if (!fc || fc.takenBy) return;

    const tapTimeMs = nativeEventTimestampMs ?? this.nowMs();
    const lang = this.liveSettings?.lang ?? 'ja';
    const poem = this.currentPoem;

    if (!this.isKara && poemId === poem.id) {
      this.roundDone = true;
      this.stopTimers();
      this.callbacks.onStopSpeech?.();
      this.callbacks.onPlaySfx?.('slap');

      const baseTime = this.kimarijiPassedMs > 0 ? this.kimarijiPassedMs : this.roundStartMs;
      const reactionMs = Math.max(80, Math.round(tapTimeMs - baseTime));

      fc.takenBy = 'player';
      this.poppingCardId = poemId;
      this.shakingCard = null;
      this.playerTaken++;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.roundReactionList.push(reactionMs);

      const ps = this.ensureWorkingPoemStat(poemId);
      const isFirstTime = ps.taken === 0;
      ps.taken++;
      ps.totalMs += reactionMs;
      if (ps.fastestMs === null || reactionMs < ps.fastestMs) {
        ps.fastestMs = reactionMs;
      }

      this.eventNonce++;
      this.readerComment = translate(lang, 'play.cutin.comment', { author: poem.author });
      this.reactionBadge = { reactionMs, combo: this.combo };
      this.feedback = null;
      this.cutin = {
        poem,
        reactionMs,
        isFirstTime,
        nonce: this.eventNonce,
      };

      this.emit();

      this.nextTimer = setTimeout(() => {
        this.nextTimer = null;
        this.poppingCardId = null;
        this.startNextRound();
      }, 1250);
    } else {
      this.callbacks.onPlaySfx?.('error');
      this.otetsukiCount++;
      this.combo = 0;
      this.sessionHadOtetsuki = true;

      this.eventNonce++;
      this.shakingCard = { poemId, nonce: this.eventNonce };

      const targetId = this.isKara ? poemId : poem.id;
      this.ensureWorkingPoemStat(targetId).otetsuki++;

      this.cutin = null;
      this.readerComment = translate(lang, 'play.otetsuki.comment');
      this.feedback = this.isKara
        ? {
            text: translate(lang, 'play.otetsuki.karaFeedback', {
              prefix: Array.from(poem.kamiRead).slice(0, 6).join(''),
            }),
            tag: translate(lang, 'play.otetsuki.tag'),
          }
        : {
            text: translate(lang, 'play.otetsuki.wrongCardFeedback', {
              kimariji: fc.poem.kimariji,
              author: fc.poem.author,
            }),
            tag: translate(lang, 'play.otetsuki.tag'),
          };

      this.emit();
    }
  }

  resolveKaraPass(manual: boolean): void {
    if (!this.active || this.roundDone || !this.currentPoem) return;

    const lang = this.liveSettings?.lang ?? 'ja';
    const poem = this.currentPoem;

    if (this.isKara) {
      this.roundDone = true;
      this.stopTimers();
      this.callbacks.onStopSpeech?.();
      this.callbacks.onPlaySfx?.('pass');

      this.karaAvoided++;
      this.cutin = null;
      this.readerComment = translate(lang, 'play.kara.comment');
      this.feedback = {
        text: translate(lang, 'play.kara.feedback', {
          kami: poem.kami,
          author: poem.author,
        }),
        tag: translate(lang, 'play.kara.tag'),
      };

      this.emit();

      this.nextTimer = setTimeout(() => {
        this.nextTimer = null;
        this.startNextRound();
      }, 1000);
    } else if (manual) {
      this.callbacks.onPlaySfx?.('error');
      this.otetsukiCount++;
      this.combo = 0;
      this.sessionHadOtetsuki = true;
      this.ensureWorkingPoemStat(poem.id).otetsuki++;

      this.feedback = {
        text: translate(lang, 'play.notKara.feedback', {
          kimariji: poem.kimariji,
          author: poem.author,
        }),
        tag: translate(lang, 'play.notKara.tag'),
      };

      this.emit();
    }
  }

  private finishGame(): void {
    this.active = false;
    this.stopTimers();
    this.opponentProvider?.dispose();
    this.opponentProvider = null;
    this.callbacks.onStopSpeech?.();

    const baseProfile = this.baseProfile;
    const settings = this.liveSettings ?? baseProfile?.settings;
    if (!baseProfile || !settings) {
      this.emit();
      return;
    }

    const totalField = this.fieldCards.length;
    const acc = totalField > 0 ? Math.round((this.playerTaken / totalField) * 100) : 0;
    const avgMs =
      this.roundReactionList.length > 0
        ? Math.round(
            this.roundReactionList.reduce((sum, v) => sum + v, 0) /
              this.roundReactionList.length,
          )
        : null;
    const bestSessionMs =
      this.roundReactionList.length > 0 ? Math.min(...this.roundReactionList) : null;

    const prevStats = baseProfile.matchStats;
    const nextFastestMs =
      bestSessionMs !== null &&
      (prevStats.fastestMs === null || bestSessionMs < prevStats.fastestMs)
        ? bestSessionMs
        : prevStats.fastestMs;

    const historyEntry = {
      date: formatHistoryDate(this.wallClock()),
      cardCount: settings.cardCount,
      karaCount: settings.karaCount,
      acc,
      avgMs: avgMs ?? 0,
      otetsuki: this.otetsukiCount,
      assistUsed: this.sessionAssistUsed,
    };
    const nextHistory = [...prevStats.history, historyEntry].slice(-30);

    const nextMatchStats = {
      totalGames: prevStats.totalGames + 1,
      totalRounds: prevStats.totalRounds + totalField,
      totalTaken: prevStats.totalTaken + this.playerTaken,
      totalOtetsuki: prevStats.totalOtetsuki + this.otetsukiCount,
      totalKaraAvoided: prevStats.totalKaraAvoided + this.karaAvoided,
      fastestMs: nextFastestMs,
      history: nextHistory,
      perPoem: clonePerPoem(this.workingPerPoem),
    };

    const gainedXp = calculateMatchXp({
      playerTaken: this.playerTaken,
      karaAvoided: this.karaAvoided,
      sessionHadOtetsuki: this.sessionHadOtetsuki,
      maxCombo: this.maxCombo,
    });

    const { newlyUnlocked, nextUnlockedIds } = evaluateNewBadges({
      matchStats: nextMatchStats,
      unlockedBadges: baseProfile.progression.unlockedBadges,
      maxCombo: this.maxCombo,
      sessionHadOtetsuki: this.sessionHadOtetsuki,
      playerTaken: this.playerTaken,
      bestSessionMs,
      cardCount: settings.cardCount,
      poems: this.poems,
    });

    const updatedProfile: ProfileData = {
      ...baseProfile,
      settings: { ...settings },
      matchStats: nextMatchStats,
      progression: {
        ...baseProfile.progression,
        xp: baseProfile.progression.xp + gainedXp,
        unlockedBadges: nextUnlockedIds,
      },
    };

    const resultSummary: MatchResultSummary = {
      opponentMode: settings.opponentMode,
      playerTaken: this.playerTaken,
      cpuTaken: this.cpuTaken,
      totalField,
      acc,
      avgMs,
      otetsukiCount: this.otetsukiCount,
      karaAvoided: this.karaAvoided,
      gainedXp,
      newlyUnlocked,
      assistUsed: this.sessionAssistUsed,
      partnerPoem: getPartnerPoem(settings.partnerPoemId),
    };

    this.result = resultSummary;
    this.callbacks.onMatchFinished?.(updatedProfile, resultSummary);
    this.emit();
  }
}
