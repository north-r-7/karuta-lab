import { Crown, Volume2, X } from 'lucide-react';
import { useId } from 'react';
import { resolveAssetUrl } from '../data/poems';
import { useTranslation } from '../i18n';
import type { Poem, PoemStat } from '../types/models';
import { ModalDialog } from './ModalDialog';

interface PoemDetailModalProps {
  poem: Poem | null;
  stat?: PoemStat;
  onClose: () => void;
  onSpeak: (poem: Poem) => void;
  onSetPartner: (poemId: number) => void;
}

export function PoemDetailModal({
  poem,
  stat,
  onClose,
  onSpeak,
  onSetPartner,
}: PoemDetailModalProps) {
  const { t } = useTranslation();
  const titleId = useId();

  const statsSummaryText =
    stat && stat.seen > 0
      ? t('modal.poem.statsSummary', {
          bondLv: Math.min(10, stat.taken),
          seen: stat.seen,
          taken: stat.taken,
          acc: Math.round((stat.taken / stat.seen) * 100),
          otetsuki: stat.otetsuki,
          avgSpeed: stat.taken > 0 ? `${(stat.totalMs / stat.taken / 1000).toFixed(2)}秒` : '--',
        })
      : t('modal.poem.statsNone');

  return (
    <ModalDialog
      open={poem !== null}
      onClose={onClose}
      labelledBy={titleId}
      lightDismiss
      maxWidthClass="max-w-2xl"
    >
      {poem && (
        <div className="surface rounded-3xl w-full overflow-hidden shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-12">
            {/* Left Character Visual */}
            <div
              className={`sm:col-span-5 relative min-h-[196px] sm:min-h-[380px] flex flex-col justify-end p-4 text-white class-bg-${poem.poetClass}`}
            >
              {/* Mobile Top-Right Close Button Overlay */}
              <button
                type="button"
                onClick={onClose}
                aria-label={t('modal.poem.closeAria')}
                className="sm:hidden absolute top-3 right-3 z-20 w-10 h-10 rounded-xl bg-black/50 text-white backdrop-blur-sm flex items-center justify-center hover:bg-black/65 transition"
              >
                <X aria-hidden="true" className="w-5 h-5" />
              </button>

              {poem.hasArt ? (
                <img
                  src={resolveAssetUrl(poem.art)}
                  alt={poem.author}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-top"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 border-white/40 flex items-center justify-center font-mincho text-3xl sm:text-4xl font-extrabold bg-black/20 backdrop-blur-sm">
                    {poem.author.slice(0, 1)}
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="relative z-10 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black rarity-${poem.rarity}`}
                  >
                    {poem.rarity}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 backdrop-blur-sm">
                    {t(`poetClass.${poem.poetClass}`)}
                  </span>
                </div>
                <div className="text-xs font-bold text-amber-300">{poem.epithet}</div>
                <h1 id={titleId} className="font-mincho text-xl font-extrabold">
                  {poem.author}
                </h1>
              </div>
            </div>

            {/* Right Details */}
            <div className="sm:col-span-7 p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold btn-accent">
                    {t('modal.poem.num', { id: poem.id })}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold kimariji-badge">
                    {t('modal.poem.kimariji', {
                      kimariji: poem.kimariji,
                      len: poem.kimarijiLen,
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('modal.poem.closeAria')}
                  className="hidden sm:flex w-9 h-9 items-center justify-center rounded-xl surface-alt hover:opacity-80 shrink-0"
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>

              <div className="surface-alt rounded-xl p-3 border-l-4 border-amber-400">
                <div className="text-[10px] font-bold text-muted mb-0.5">
                  {t('modal.poem.quoteLabel')}
                </div>
                <p className="text-xs font-bold italic leading-relaxed">「{poem.quote}」</p>
              </div>

              <div className="surface-alt rounded-2xl p-3 sm:p-3.5 space-y-1.5">
                <div className="font-mincho text-sm sm:text-base font-extrabold leading-relaxed">
                  {poem.kami}
                </div>
                <div className="text-[11px] text-muted">{poem.kamiRead}</div>
                <div className="h-px bg-gray-200 dark:bg-gray-700 my-1.5" />
                <div className="font-mincho text-sm sm:text-base font-extrabold text-accent leading-relaxed">
                  {poem.shimo}
                </div>
                <div className="text-[11px] text-muted">{poem.shimoKana}</div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-muted">
                  {t('modal.poem.meaningLabel')}
                </div>
                <p className="text-xs leading-relaxed mt-0.5">{poem.meaning}</p>
              </div>

              <div className="text-[11px] text-muted surface-alt rounded-xl p-2.5">
                {statsSummaryText}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSpeak(poem)}
                  className="flex-1 py-2.5 px-2 rounded-xl btn-accent font-extrabold text-xs flex items-center justify-center gap-1.5 min-h-11"
                >
                  <Volume2 aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>{t('modal.poem.speak')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetPartner(poem.id)}
                  className="flex-1 py-2.5 px-2 rounded-xl bg-amber-500 text-white hover:bg-amber-600 font-extrabold text-xs flex items-center justify-center gap-1.5 transition min-h-11"
                >
                  <Crown aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>{t('modal.poem.setPartner')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
