import { Layers, Play, Sparkles, X } from 'lucide-react';
import { useId } from 'react';
import {
  FIELD_COUNTS,
  GOSHIKI_COLORS,
  KARA_COUNTS,
  OPPONENT_MODES,
  SET_MODES,
} from '../data/poems';
import { getMaxKaraCount } from '../domain/deckBuilder';
import { useTranslation } from '../i18n';
import type { ProfileSettings } from '../types/models';
import { ModalDialog } from './ModalDialog';

interface RuleBottomSheetModalProps {
  open: boolean;
  settings: ProfileSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<ProfileSettings>) => void;
  onStartGame: () => void;
}

export function RuleBottomSheetModal({
  open,
  settings,
  onClose,
  onUpdateSettings,
  onStartGame,
}: RuleBottomSheetModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const maxKara = getMaxKaraCount(settings.cardCount);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      lightDismiss
      variant="bottom-sheet"
      maxWidthClass="max-w-lg"
    >
      <div className="surface rounded-t-3xl sm:rounded-3xl w-full shadow-2xl max-h-[min(88dvh,calc(100dvh-0.75rem))] sm:max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="px-4 pt-2.5 pb-3 border-b border-[var(--border-color)] shrink-0">
          <div
            aria-hidden="true"
            className="sm:hidden w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600 mx-auto mb-2.5"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 id={titleId} className="font-extrabold text-base flex items-center gap-2">
                <Layers aria-hidden="true" className="w-5 h-5 text-accent shrink-0" />
                <span className="truncate">{t('home.ruleSheet.title')}</span>
              </h1>
              <div className="mt-1">
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                  {t('home.rules.deckSummary', {
                    cardCount: settings.cardCount,
                    karaCount: settings.karaCount,
                  })}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('modal.poem.closeAria')}
              className="w-10 h-10 rounded-xl surface-alt hover:opacity-80 transition flex items-center justify-center shrink-0"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Rules Body: 1. Opponent -> 2. Field Cards -> 3. Deck Set -> 4. Kara-fuda */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          {/* 1. Opponent Mode */}
          <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
            <legend className="text-xs font-extrabold flex items-center gap-1.5 mb-1.5">
              <Sparkles aria-hidden="true" className="w-4 h-4 text-accent" />
              {t('home.mode.heading')}
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {OPPONENT_MODES.map((opp) => {
                const active = settings.opponentMode === opp;
                return (
                  <button
                    key={opp}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ opponentMode: opp })}
                    className={`py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition min-h-12 ${
                      active
                        ? 'btn-accent border-transparent shadow-sm'
                        : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {t(`home.opp.${opp}.label`)}
                    <span className="block text-[10px] font-normal opacity-80">
                      {t(`home.opp.${opp}.sub`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Field Cards */}
          <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
            <legend className="text-xs font-extrabold text-muted mb-1.5">
              {t('home.rules.fieldLabel')}
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {FIELD_COUNTS.map((count) => {
                const active = settings.cardCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ cardCount: count })}
                    className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition min-h-12 ${
                      active
                        ? 'btn-accent border-transparent shadow-sm'
                        : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {count}枚
                    <span className="block text-[10px] font-normal opacity-80">
                      {t(`home.field.${count}.sub`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Deck Set Selection */}
          <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
            <legend className="text-xs font-extrabold text-muted mb-1.5">
              {t('home.rules.setLabel')}
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SET_MODES.map((mode) => {
                const active = settings.setMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ setMode: mode })}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition min-h-11 ${
                      active
                        ? 'btn-accent border-transparent shadow-sm'
                        : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {t(`home.set.${mode}`)}
                  </button>
                );
              })}
            </div>

            {settings.setMode === 'goshiki' && (
              <div className="pt-1.5 grid grid-cols-3 sm:grid-cols-5 gap-2">
                {GOSHIKI_COLORS.map((color) => {
                  const active = settings.goshikiColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ goshikiColor: color })}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition min-h-11 ${
                        active ? 'btn-accent border-transparent shadow-sm' : 'surface-alt'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-3 h-3 rounded-full shrink-0 goshiki-${color}`}
                      />
                      <span>{t(`color.${color}`)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          {/* 4. Kara-fuda */}
          <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <legend className="text-xs font-extrabold text-muted">
                {t('home.rules.karaLabel')}
              </legend>
              <span className="text-[11px] text-muted">
                {maxKara === 0
                  ? t('home.rules.karaNoteZero')
                  : t('home.rules.karaNoteMax', { maxKara })}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {KARA_COUNTS.map((kara) => {
                const disabled = kara > maxKara;
                const active = settings.karaCount === kara;
                return (
                  <button
                    key={kara}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ karaCount: kara })}
                    className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition min-h-12 ${
                      disabled
                        ? 'opacity-30 cursor-not-allowed surface-alt'
                        : active
                          ? 'btn-accent border-transparent shadow-sm'
                          : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {kara}枚
                    <span className="block text-[10px] font-normal opacity-80">
                      {t(`home.kara.${kara}.sub`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Sticky Safe-Area Footer */}
        <div className="px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--border-color)] surface shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartGame();
            }}
            className="w-full py-3.5 rounded-2xl btn-accent font-extrabold text-base shadow-lg flex items-center justify-center gap-2 min-h-[52px]"
          >
            <Play aria-hidden="true" className="w-5 h-5 fill-current" />
            {t('home.ruleSheet.startWithRules')}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
