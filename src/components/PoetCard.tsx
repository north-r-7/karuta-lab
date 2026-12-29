import { resolveAssetUrl } from '../data/poems';
import { useTranslation } from '../i18n';
import type { Poem, PoemStat } from '../types/models';

interface ShowcasePoetCardProps {
  variant: 'showcase';
  poem: Poem;
  selected: boolean;
  onSelect: (poemId: number) => void;
}

interface ZukanPoetCardProps {
  variant: 'zukan';
  poem: Poem;
  stat?: PoemStat;
  onSelect: (poemId: number) => void;
}

export type PoetCardProps = ShowcasePoetCardProps | ZukanPoetCardProps;

export function PoetCard(props: PoetCardProps) {
  const { t } = useTranslation();
  const { poem, onSelect } = props;
  const classLabel = t(`poetClass.${poem.poetClass}`);
  const artSrc = poem.hasArt ? resolveAssetUrl(poem.art) : '';

  if (props.variant === 'showcase') {
    const { selected } = props;
    return (
      <button
        type="button"
        onClick={() => onSelect(poem.id)}
        className={`group text-left cursor-pointer relative rounded-2xl overflow-hidden border-2 transition aspect-[3/4] w-full ${
          selected
            ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-md'
            : 'border-transparent hover:border-amber-400/60'
        }`}
      >
        <img
          src={artSrc}
          alt={poem.author}
          loading="lazy"
          className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black rarity-${poem.rarity}`}>
            {poem.rarity}
          </span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/55 text-white">
            {classLabel}
          </span>
        </div>
        {selected && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400 text-gray-900 shadow">
            {t('home.gallery.partnerBadge')}
          </span>
        )}
        <div className="absolute bottom-0 inset-x-0 p-2 text-white">
          <div className="text-[9px] font-bold text-amber-300 leading-tight truncate">
            {poem.epithet}
          </div>
          <div className="font-mincho font-extrabold text-xs leading-tight truncate">
            {poem.author}
          </div>
          <div className="text-[9px] text-white/75 truncate mt-0.5">
            #{poem.id} {poem.kimariji}…
          </div>
        </div>
      </button>
    );
  }

  const ps = props.stat;
  const collected = Boolean(ps && ps.taken > 0);
  const bondLv = collected && ps ? Math.min(10, ps.taken) : 0;
  const bondText = collected ? t('zukan.bondLv', { level: bondLv }) : t('zukan.uncollected');

  if (poem.hasArt) {
    return (
      <button
        type="button"
        onClick={() => onSelect(poem.id)}
        className="group text-left surface rounded-2xl overflow-hidden cursor-pointer hover:border-amber-400 transition shadow-sm flex flex-col w-full"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <img
            src={artSrc}
            alt={poem.author}
            loading="lazy"
            className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
          <div className="absolute top-2 left-2 flex items-center gap-1">
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-black rarity-${poem.rarity}`}>
              {poem.rarity}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-black/55 text-white">
              {classLabel}
            </span>
          </div>
          <span
            className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
              collected ? 'bg-emerald-500 text-white' : 'bg-black/55 text-white/80'
            }`}
          >
            {bondText}
          </span>
          <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
            <div className="text-[10px] font-bold text-amber-300">{poem.epithet}</div>
            <div className="font-mincho font-extrabold text-base leading-tight">{poem.author}</div>
          </div>
        </div>
        <div className="p-3 space-y-1 flex-1 flex flex-col justify-between w-full">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`w-2 h-2 rounded-full goshiki-${poem.color}`} />
              <span className="text-[11px] font-bold text-muted">#{poem.id}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold kimariji-badge">
                {poem.kimariji} ({poem.kimarijiLen}字)
              </span>
            </div>
            <div className="font-mincho font-bold text-xs leading-snug">{poem.kami}</div>
            <div className="font-mincho font-bold text-xs text-accent leading-snug">
              {poem.shimo}
            </div>
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(poem.id)}
      className="text-left surface rounded-2xl overflow-hidden cursor-pointer hover:border-accent transition shadow-sm flex flex-col w-full"
    >
      <div
        className={`class-bg-${poem.poetClass} px-3.5 py-2.5 text-white flex items-center justify-between gap-2 w-full`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black rarity-${poem.rarity}`}>
              {poem.rarity}
            </span>
            <span className="text-[10px] text-amber-200 font-bold truncate">{poem.epithet}</span>
          </div>
          <div className="font-mincho font-extrabold text-sm truncate mt-0.5">{poem.author}</div>
        </div>
        <div className="w-9 h-9 rounded-full border border-white/35 bg-black/20 flex items-center justify-center font-mincho font-extrabold text-sm shrink-0">
          {poem.author.slice(0, 1)}
        </div>
      </div>
      <div className="p-3 space-y-1 flex-1 flex flex-col justify-between w-full">
        <div>
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full goshiki-${poem.color}`} />
              <span className="text-[11px] font-bold text-muted">#{poem.id}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold kimariji-badge">
                {poem.kimariji} ({poem.kimarijiLen}字)
              </span>
            </div>
            <span
              className={`text-[10px] font-bold ${
                collected ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'
              }`}
            >
              {bondText}
            </span>
          </div>
          <div className="font-mincho font-bold text-xs leading-snug">{poem.kami}</div>
          <div className="font-mincho font-bold text-xs text-accent leading-snug">
            {poem.shimo}
          </div>
        </div>
      </div>
    </button>
  );
}
