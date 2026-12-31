import type { Poem } from '../types/models';

export interface KarutaCardProps {
  poem: Poem;
  taken: boolean;
  isPopping?: boolean;
  isShaking?: boolean;
  horizontalText: boolean;
  hiraganaOnly: boolean;
  showCardHint: boolean;
  compact?: boolean;
  onSelect: (poemId: number, nativeEventTimestampMs: number) => void;
}

export function KarutaCard({
  poem,
  taken,
  isPopping = false,
  isShaking = false,
  horizontalText,
  hiraganaOnly,
  showCardHint,
  compact = false,
  onSelect,
}: KarutaCardProps) {
  const displayText = hiraganaOnly ? poem.shimoKana : poem.shimo;
  const modeClass = horizontalText ? 'horizontal-mode' : 'vertical-mode';
  const compactClass = compact ? 'compact' : '';
  const hintClass = showCardHint && !taken ? 'has-hint' : '';

  let stateClass = '';
  if (isPopping) {
    stateClass = 'animate-pop-success';
  } else if (taken) {
    stateClass = 'card-taken';
  } else if (isShaking) {
    stateClass = 'animate-shake';
  }

  return (
    <button
      type="button"
      disabled={taken && !isPopping}
      onClick={() => {
        // Capture high-resolution native event timestamp immediately before React reconciliation
        const now = performance.now();
        onSelect(poem.id, now);
      }}
      className={`karuta-card font-mincho font-bold text-sm sm:text-base ${modeClass} ${compactClass} ${hintClass} ${stateClass}`}
    >
      {showCardHint && !taken && (
        <span
          className="absolute top-1 left-1 max-w-[calc(100%-0.5rem)] truncate px-1.5 py-0.5 rounded text-[10px] leading-tight font-sans font-extrabold kimariji-badge"
          style={{ writingMode: 'horizontal-tb' }}
        >
          {poem.kimariji}
        </span>
      )}
      {poem.hasArt && !taken && (
        <span
          className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-amber-400"
          title="SSR/SRイラスト歌人"
        />
      )}
      <span>{displayText}</span>
    </button>
  );
}
