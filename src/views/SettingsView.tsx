import {
  ArrowLeft,
  Check,
  Database,
  Download,
  Globe,
  Palette,
  Settings,
  SlidersHorizontal,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useId } from 'react';
import { SKINS, TEMPO_IDS } from '../data/poems';
import { useTranslation } from '../i18n';
import type { ProfileSettings, SkinId } from '../types/models';

interface SettingsViewProps {
  settings: ProfileSettings;
  onUpdateSettings: (patch: Partial<ProfileSettings>) => void;
  onApplySkin: (skinId: SkinId) => void;
  onExportJson: () => void;
  onOpenResetModal: () => void;
  onBack: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onApplySkin,
  onExportJson,
  onOpenResetModal,
  onBack,
}: SettingsViewProps) {
  const { t } = useTranslation();
  const baseId = useId();

  const hiraganaId = `${baseId}-hiragana`;
  const horizontalId = `${baseId}-horizontal`;
  const kimarijiId = `${baseId}-kimariji`;
  const cardHintId = `${baseId}-card-hint`;
  const voiceId = `${baseId}-voice`;
  const soundId = `${baseId}-sound`;

  return (
    <section className="space-y-5 pb-8 max-w-4xl mx-auto">
      {/* Page Header & Back Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <Settings aria-hidden="true" className="w-6 h-6 text-accent" />
            {t('settings.heading')}
          </h1>
          <p className="text-xs text-muted mt-0.5">{t('settings.caption')}</p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl surface text-xs font-extrabold flex items-center gap-1.5 hover:opacity-85 transition shadow-sm"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          {t('settings.back')}
        </button>
      </div>

      {/* 1. Skin Theme Section */}
      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm">
        <fieldset className="border-0 p-0 m-0 min-w-0 space-y-3">
          <legend className="font-extrabold text-base flex items-center gap-2 mb-1">
            <Palette aria-hidden="true" className="w-5 h-5 text-accent" />
            {t('settings.skin.heading')}
          </legend>
          <p className="text-xs text-muted">{t('settings.skin.desc')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            {SKINS.map((sk) => {
              const selected = sk.id === settings.skinId;
              return (
                <button
                  key={sk.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onApplySkin(sk.id)}
                  className={`text-left rounded-2xl p-3.5 border-2 transition min-h-12 flex flex-col justify-between gap-2 ${
                    selected
                      ? 'border-accent bg-accent-soft shadow-sm'
                      : 'surface-alt border-transparent hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {sk.swatch.map((colorHex) => (
                        <span
                          key={colorHex}
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ background: colorHex }}
                        />
                      ))}
                    </div>
                    {selected && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold btn-accent">
                        <Check aria-hidden="true" className="w-3 h-3" />
                        {t('settings.selectedBadge')}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="font-extrabold text-xs">{t(`skin.${sk.id}.name`)}</div>
                    <div className="text-[11px] text-muted mt-0.5">{t(`skin.${sk.id}.desc`)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* 2. Display & Learning Assist Section */}
      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm">
        <fieldset className="border-0 p-0 m-0 min-w-0 space-y-3">
          <legend className="font-extrabold text-base flex items-center gap-2 mb-1">
            <SlidersHorizontal aria-hidden="true" className="w-5 h-5 text-accent" />
            {t('settings.assist.heading')}
          </legend>
          <p className="text-xs text-muted">{t('settings.assist.desc')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={hiraganaId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">
                  {t('home.assist.hiragana.title')}
                </span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('home.assist.hiragana.desc')}
                </span>
              </label>
              <input
                id={hiraganaId}
                name="hiraganaOnly"
                type="checkbox"
                checked={settings.hiraganaOnly}
                onChange={(e) => onUpdateSettings({ hiraganaOnly: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={horizontalId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">
                  {t('home.assist.horizontal.title')}
                </span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('home.assist.horizontal.desc')}
                </span>
              </label>
              <input
                id={horizontalId}
                name="horizontalText"
                type="checkbox"
                checked={settings.horizontalText}
                onChange={(e) => onUpdateSettings({ horizontalText: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={kimarijiId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">
                  {t('home.assist.kimariji.title')}
                </span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('home.assist.kimariji.desc')}
                </span>
              </label>
              <input
                id={kimarijiId}
                name="showKimariji"
                type="checkbox"
                checked={settings.showKimariji}
                onChange={(e) => onUpdateSettings({ showKimariji: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={cardHintId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">{t('home.assist.hint.title')}</span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('home.assist.hint.desc')}
                </span>
              </label>
              <input
                id={cardHintId}
                name="showCardHint"
                type="checkbox"
                checked={settings.showCardHint}
                onChange={(e) => onUpdateSettings({ showCardHint: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>
          </div>

          <p className="text-[11px] text-muted leading-relaxed pt-0.5">
            {t('settings.assist.historyNote')}
          </p>
        </fieldset>
      </div>

      {/* 3. Audio & Reading Tempo Section */}
      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm">
        <fieldset className="border-0 p-0 m-0 min-w-0 space-y-4">
          <legend className="font-extrabold text-base flex items-center gap-2 mb-1">
            <Volume2 aria-hidden="true" className="w-5 h-5 text-accent" />
            {t('settings.audio.heading')}
          </legend>
          <p className="text-xs text-muted -mt-1">{t('settings.audio.desc')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={voiceId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">{t('home.assist.voice.title')}</span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('home.assist.voice.desc')}
                </span>
              </label>
              <input
                id={voiceId}
                name="voiceOn"
                type="checkbox"
                checked={settings.voiceOn}
                onChange={(e) => onUpdateSettings({ voiceOn: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 min-h-12">
              <label htmlFor={soundId} className="cursor-pointer flex-1">
                <span className="block text-xs font-extrabold">
                  {t('settings.audio.sound.title')}
                </span>
                <span className="block text-[11px] text-muted mt-0.5">
                  {t('settings.audio.sound.desc')}
                </span>
              </label>
              <input
                id={soundId}
                name="soundOn"
                type="checkbox"
                checked={settings.soundOn}
                onChange={(e) => onUpdateSettings({ soundOn: e.target.checked })}
                className="w-5 h-5 shrink-0 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </div>
          </div>

          {/* Reading Tempo */}
          <div>
            <div className="text-xs font-bold text-muted mb-2">{t('home.tempo.heading')}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEMPO_IDS.map((tempo) => {
                const active = settings.tempoId === tempo;
                return (
                  <button
                    key={tempo}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ tempoId: tempo })}
                    className={`py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition min-h-11 ${
                      active
                        ? 'btn-accent border-transparent shadow-sm'
                        : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {t(`home.tempo.${tempo}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Future slot: Competitive Karuta recitation audio */}
          <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 opacity-80 border-dashed">
            <div>
              <div className="text-xs font-bold">{t('settings.audio.recitationSlot.title')}</div>
              <div className="text-[11px] text-muted mt-0.5">
                {t('settings.audio.recitationSlot.desc')}
              </div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
              {t('settings.comingSoonBadge')}
            </span>
          </div>
        </fieldset>
      </div>

      {/* 4. Upcoming Extension Slots (Language & Progressive Unlock) */}
      <div className="surface rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
        <h2 className="font-extrabold text-base flex items-center gap-2">
          <Globe aria-hidden="true" className="w-5 h-5 text-accent" />
          {t('settings.future.heading')}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 opacity-80 border-dashed">
            <div>
              <div className="text-xs font-bold">{t('settings.future.lang.title')}</div>
              <div className="text-[11px] text-muted mt-0.5">{t('settings.future.lang.desc')}</div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
              {t('settings.comingSoonBadge')}
            </span>
          </div>

          <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3 opacity-80 border-dashed">
            <div>
              <div className="text-xs font-bold">{t('settings.future.unlock.title')}</div>
              <div className="text-[11px] text-muted mt-0.5">
                {t('settings.future.unlock.desc')}
              </div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
              {t('settings.comingSoonBadge')}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Data Management & Danger Area */}
      <div className="surface rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
        <div>
          <h2 className="font-extrabold text-base flex items-center gap-2">
            <Database aria-hidden="true" className="w-5 h-5 text-accent" />
            {t('settings.data.heading')}
          </h2>
          <p className="text-xs text-muted mt-0.5">{t('settings.data.desc')}</p>
        </div>

        {/* Export JSON */}
        <div className="surface-alt rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold">{t('settings.data.export.title')}</div>
            <div className="text-[11px] text-muted mt-0.5">{t('settings.data.export.desc')}</div>
          </div>
          <button
            type="button"
            onClick={onExportJson}
            className="self-start sm:self-auto shrink-0 px-3.5 py-2 rounded-xl surface text-xs font-extrabold flex items-center gap-1.5 hover:opacity-85 transition shadow-sm"
          >
            <Download aria-hidden="true" className="w-4 h-4" />
            {t('settings.data.export.action')}
          </button>
        </div>

        {/* Future slot: Multi-profile & Backup JSON Import */}
        <div className="surface-alt rounded-xl p-3.5 flex items-center justify-between gap-3 opacity-80 border-dashed">
          <div>
            <div className="text-xs font-bold">{t('settings.data.importSlot.title')}</div>
            <div className="text-[11px] text-muted mt-0.5">
              {t('settings.data.importSlot.desc')}
            </div>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
            {t('settings.comingSoonBadge')}
          </span>
        </div>

        {/* Danger Action: Reset Stats */}
        <div className="rounded-xl p-3.5 border border-rose-500/35 bg-rose-500/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
              {t('settings.data.reset.title')}
            </div>
            <div className="text-[11px] text-muted mt-0.5">{t('settings.data.reset.desc')}</div>
          </div>
          <button
            type="button"
            onClick={onOpenResetModal}
            className="self-start sm:self-auto shrink-0 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1.5 hover:bg-rose-700 transition shadow-sm"
          >
            <Trash2 aria-hidden="true" className="w-4 h-4" />
            {t('settings.data.reset.action')}
          </button>
        </div>
      </div>
    </section>
  );
}
