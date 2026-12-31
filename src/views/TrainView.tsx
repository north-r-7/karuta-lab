import { BookOpen, Brain, Flame, Sparkles, Timer, Zap } from 'lucide-react';
import { useMemo } from 'react';
import { POEMS } from '../data/poems';
import { computePoemAnalytics } from '../domain/progression';
import { useTranslation } from '../i18n';
import type { ProfileData } from '../types/models';

interface TrainViewProps {
  profile: ProfileData;
  onTrainWeak: () => void;
}

export function TrainView({ profile, onTrainWeak }: TrainViewProps) {
  const { t } = useTranslation();

  const weakPoemCount = useMemo(() => {
    return POEMS.reduce((count, poem) => {
      const row = computePoemAnalytics(poem, profile.matchStats.perPoem[poem.id]);
      const isWeak =
        row.stat.seen > 0 && ((row.acc !== null && row.acc < 70) || row.stat.otetsuki > 0);
      return isWeak ? count + 1 : count;
    }, 0);
  }, [profile.matchStats.perPoem]);

  return (
    <section className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <BookOpen aria-hidden="true" className="w-6 h-6 text-accent shrink-0" />
          {t('train.heading')}
        </h1>
        <p className="text-xs text-muted mt-0.5 leading-relaxed">{t('train.caption')}</p>
      </div>

      {/* Active Training Section */}
      <div className="surface rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
        <h2 className="font-extrabold text-base flex items-center gap-2">
          <Flame aria-hidden="true" className="w-5 h-5 text-amber-500 shrink-0" />
          {t('train.activeSection.heading')}
        </h2>

        <div className="surface-alt rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-sm">{t('train.weak.title')}</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-accent-soft text-accent">
                {t('train.weak.countLabel', { count: weakPoemCount })}
              </span>
            </div>
            <p className="text-xs text-muted leading-relaxed">{t('train.weak.desc')}</p>
            <p className="text-[11px] text-muted">{t('train.weak.noDataNote')}</p>
          </div>

          <button
            type="button"
            onClick={onTrainWeak}
            className="w-full sm:w-auto justify-center shrink-0 px-4 py-3 rounded-xl btn-accent text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-md min-h-11"
          >
            <Zap aria-hidden="true" className="w-4 h-4 shrink-0" />
            {t('train.weak.action')}
          </button>
        </div>
      </div>

      {/* Phase 2 Upcoming Practice Modes */}
      <div className="surface rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
        <h2 className="font-extrabold text-base flex items-center gap-2">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-accent shrink-0" />
          {t('train.upcomingSection.heading')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="surface-alt rounded-2xl p-4 space-y-2 border-dashed opacity-85">
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <Brain aria-hidden="true" className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
                {t('train.comingSoonBadge')}
              </span>
            </div>
            <h3 className="font-extrabold text-sm">{t('train.memorization.title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('train.memorization.desc')}</p>
          </div>

          <div className="surface-alt rounded-2xl p-4 space-y-2 border-dashed opacity-85">
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <Timer aria-hidden="true" className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
                {t('train.comingSoonBadge')}
              </span>
            </div>
            <h3 className="font-extrabold text-sm">{t('train.fudanagashi.title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('train.fudanagashi.desc')}</p>
          </div>

          <div className="surface-alt rounded-2xl p-4 space-y-2 border-dashed opacity-85">
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <BookOpen aria-hidden="true" className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
                {t('train.comingSoonBadge')}
              </span>
            </div>
            <h3 className="font-extrabold text-sm">{t('train.mnemonic.title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('train.mnemonic.desc')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
