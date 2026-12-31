import { useId } from 'react';
import type { MatchResultSummary } from '../domain/matchSessionEngine';
import { useTranslation } from '../i18n';
import { ModalDialog } from './ModalDialog';

interface ResultModalProps {
  result: MatchResultSummary | null;
  onRetry: () => void;
  onViewStats: () => void;
  onGoHome: () => void;
  onDismiss: () => void;
}

export function ResultModal({
  result,
  onRetry,
  onViewStats,
  onGoHome,
  onDismiss,
}: ResultModalProps) {
  const { t } = useTranslation();
  const titleId = useId();

  const titleText = result
    ? result.opponentMode === 'solo'
      ? t('modal.result.soloTitle', {
          taken: result.playerTaken,
          total: result.totalField,
        })
      : result.playerTaken >= result.cpuTaken
        ? t('modal.result.winTitle')
        : t('modal.result.loseTitle')
    : '';

  return (
    <ModalDialog
      open={result !== null}
      onClose={onDismiss}
      labelledBy={titleId}
      maxWidthClass="max-w-md"
    >
      {result && (
        <div className="surface rounded-3xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <div className="text-center space-y-2">
            <div className="inline-block px-3 py-1 rounded-full text-xs font-extrabold btn-accent">
              {t('modal.result.badge')}
            </div>
            <h1 id={titleId} className="text-xl sm:text-2xl font-extrabold">
              {titleText}
            </h1>
            <p className="text-xs text-muted">
              {result.partnerPoem.author}「{result.partnerPoem.quote}」
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="surface-alt rounded-2xl p-3 text-center">
              <div className="text-[11px] text-muted font-bold">
                {t('modal.result.takenLabel')}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-accent">
                {result.playerTaken}枚 ({result.acc}%)
              </div>
            </div>
            <div className="surface-alt rounded-2xl p-3 text-center">
              <div className="text-[11px] text-muted font-bold">
                {t('modal.result.avgSpeedLabel')}
              </div>
              <div className="text-lg sm:text-xl font-extrabold">
                {result.avgMs !== null ? `${(result.avgMs / 1000).toFixed(2)}秒` : '--秒'}
              </div>
            </div>
            <div className="surface-alt rounded-2xl p-3 text-center">
              <div className="text-[11px] text-muted font-bold">
                {t('modal.result.otetKaraLabel')}
              </div>
              <div className="text-sm sm:text-base font-extrabold">
                {result.otetsukiCount}回 / {result.karaAvoided}回
              </div>
            </div>
            <div className="surface-alt rounded-2xl p-3 text-center">
              <div className="text-[11px] text-muted font-bold">{t('modal.result.xpLabel')}</div>
              <div className="text-lg sm:text-xl font-extrabold text-amber-500">
                +{result.gainedXp} XP
              </div>
            </div>
          </div>

          {result.newlyUnlocked.length > 0 && (
            <div className="surface-alt rounded-xl p-3 text-center text-xs font-bold text-amber-600 dark:text-amber-400">
              {t('modal.result.newBadges', {
                badges: result.newlyUnlocked
                  .map((b) => `「${t(`badge.${b.id}.name`)}」`)
                  .join(' '),
              })}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              autoFocus
              onClick={onRetry}
              className="flex-1 py-3 rounded-xl btn-accent font-extrabold text-sm min-h-11"
            >
              {t('modal.result.retry')}
            </button>
            <button
              type="button"
              onClick={onViewStats}
              className="flex-1 py-3 rounded-xl surface-alt font-bold text-sm min-h-11"
            >
              {t('modal.result.stats')}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="py-3 px-4 rounded-xl surface-alt font-bold text-sm min-h-11"
            >
              {t('modal.result.home')}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
