import type { OpponentMode, Poem } from '../types/models';
import type { RandomFn } from './deckBuilder';

export interface OpponentRoundContext {
  poem: Poem;
  isKara: boolean;
}

export interface OpponentProvider {
  readonly mode: OpponentMode;
  onKimarijiReached(ctx: OpponentRoundContext, onOpponentTake: () => void): void;
  cancelPendingAction(): void;
  dispose(): void;
}

export const CPU_DELAY_RANGES_MS: Record<Exclude<OpponentMode, 'solo'>, readonly [number, number]> = {
  easy: [2600, 4600],
  normal: [1300, 2600],
  hard: [650, 1450],
  master: [260, 720],
};

export class SoloOpponentProvider implements OpponentProvider {
  readonly mode: OpponentMode = 'solo';

  onKimarijiReached(): void {
    // Solo practice: opponent never takes cards
  }

  cancelPendingAction(): void {
    // No pending timers
  }

  dispose(): void {
    // Nothing to clean up
  }
}

export class CpuOpponentProvider implements OpponentProvider {
  readonly mode: Exclude<OpponentMode, 'solo'>;
  private readonly rng: RandomFn;
  private timerId: ReturnType<typeof setTimeout> | null = null;

  constructor(mode: Exclude<OpponentMode, 'solo'>, rng: RandomFn = Math.random) {
    this.mode = mode;
    this.rng = rng;
  }

  onKimarijiReached(ctx: OpponentRoundContext, onOpponentTake: () => void): void {
    this.cancelPendingAction();
    if (ctx.isKara) return;

    const [minMs, maxMs] = CPU_DELAY_RANGES_MS[this.mode] ?? [1500, 2500];
    const delayMs = minMs + this.rng() * (maxMs - minMs);

    this.timerId = setTimeout(() => {
      this.timerId = null;
      onOpponentTake();
    }, delayMs);
  }

  cancelPendingAction(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  dispose(): void {
    this.cancelPendingAction();
  }
}

export function createOpponentProvider(
  mode: OpponentMode,
  rng: RandomFn = Math.random,
): OpponentProvider {
  if (mode === 'solo') {
    return new SoloOpponentProvider();
  }
  return new CpuOpponentProvider(mode, rng);
}
