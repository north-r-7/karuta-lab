import { Upload } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { getPartnerPoem } from '../data/poems';
import { getCollectedCount, getRankInfo } from '../domain/progression';
import { useTranslation } from '../i18n';
import type { ValidatedBackupPayload } from '../storage/backupService';
import { MAX_PROFILES } from '../storage/migration';
import type { SingleProfileImportMode } from '../storage/storageRepository';
import type { LanguageCode, ProfileData } from '../types/models';
import { ModalDialog } from './ModalDialog';
import { PoetAvatar } from './PoetAvatar';

interface BackupImportConfirmModalProps {
  payload: ValidatedBackupPayload | null;
  currentProfileCount: number;
  activeProfileName: string;
  onCancel: () => void;
  onConfirm: (singleMode: SingleProfileImportMode) => void;
}

function formatDateTime(iso: string | null, lang: LanguageCode): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(lang === 'en' ? 'en-US' : 'ja-JP');
}

export function BackupImportConfirmModal({
  payload,
  currentProfileCount,
  activeProfileName,
  onCancel,
  onConfirm,
}: BackupImportConfirmModalProps) {
  const { t, lang } = useTranslation();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const addRadioId = `${baseId}-mode-add`;
  const overwriteRadioId = `${baseId}-mode-overwrite`;

  const canAddSlot = currentProfileCount < MAX_PROFILES;
  const [singleMode, setSingleMode] = useState<SingleProfileImportMode>(
    canAddSlot ? 'add' : 'overwrite-active',
  );

  useEffect(() => {
    setSingleMode(canAddSlot ? 'add' : 'overwrite-active');
  }, [canAddSlot, payload]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onConfirm(canAddSlot ? singleMode : 'overwrite-active');
  };

  const previewProfiles: ProfileData[] = payload
    ? payload.scope === 'all'
      ? Object.values(payload.state.profiles)
      : [payload.profile]
    : [];

  const exportedAtLabel = payload ? formatDateTime(payload.exportedAt, lang) : null;
  const remainSlots = Math.max(0, MAX_PROFILES - currentProfileCount);

  return (
    <ModalDialog
      open={payload !== null}
      onClose={onCancel}
      labelledBy={titleId}
      lightDismiss
      maxWidthClass="max-w-md"
    >
      {payload && (
        <form
          onSubmit={handleSubmit}
          className="surface rounded-2xl w-full p-5 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
          <h1 id={titleId} className="font-extrabold text-base flex items-center gap-2">
            <Upload aria-hidden="true" className="w-5 h-5 text-accent shrink-0" />
            {t('modal.import.title')}
          </h1>

          <p className="text-xs text-muted leading-relaxed">
            {payload.scope === 'all'
              ? t('modal.import.allDesc', { count: previewProfiles.length })
              : t('modal.import.singleDesc', { name: payload.profile.meta.name })}
          </p>

          {exportedAtLabel && (
            <div className="text-[11px] font-semibold text-muted">
              {t('modal.import.exportedAt', { date: exportedAtLabel })}
            </div>
          )}

          <ul className="space-y-2">
            {previewProfiles.map((prof) => {
              const rank = getRankInfo(prof.progression.xp);
              const collected = getCollectedCount(prof.matchStats.perPoem);
              return (
                <li
                  key={prof.meta.id}
                  className="surface-alt rounded-xl p-2.5 flex items-center gap-2.5"
                >
                  <PoetAvatar
                    poem={getPartnerPoem(prof.settings.partnerPoemId)}
                    sizeClass="w-8 h-8"
                    shapeClass="rounded-lg"
                    textSizeClass="text-xs"
                    alt=""
                  />
                  <span className="text-xs font-bold truncate">
                    {t('modal.import.profileSummaryItem', {
                      name: prof.meta.name,
                      rank: `${t(`rank.${rank.current.id}.label`)} Lv.${rank.level}`,
                      games: prof.matchStats.totalGames,
                      collected,
                    })}
                  </span>
                </li>
              );
            })}
          </ul>

          {payload.scope === 'single-profile' && (
            <div>
              {canAddSlot ? (
                <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
                  <legend className="text-xs font-extrabold mb-1.5">
                    {t('modal.import.modeLegend')}
                  </legend>
                  <div className="surface-alt rounded-xl p-2.5 flex items-center gap-2.5">
                    <input
                      id={addRadioId}
                      type="radio"
                      name="singleImportMode"
                      value="add"
                      checked={singleMode === 'add'}
                      onChange={() => setSingleMode('add')}
                      className="w-4 h-4 shrink-0 cursor-pointer"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <label htmlFor={addRadioId} className="text-xs font-bold cursor-pointer flex-1">
                      {t('modal.import.modeAdd', { remain: remainSlots })}
                    </label>
                  </div>
                  <div className="surface-alt rounded-xl p-2.5 flex items-center gap-2.5">
                    <input
                      id={overwriteRadioId}
                      type="radio"
                      name="singleImportMode"
                      value="overwrite-active"
                      checked={singleMode === 'overwrite-active'}
                      onChange={() => setSingleMode('overwrite-active')}
                      className="w-4 h-4 shrink-0 cursor-pointer"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <label
                      htmlFor={overwriteRadioId}
                      className="text-xs font-bold cursor-pointer flex-1"
                    >
                      {t('modal.import.modeOverwrite', { activeName: activeProfileName })}
                    </label>
                  </div>
                </fieldset>
              ) : (
                <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 leading-relaxed">
                  {t('modal.import.fullSlotsNote', { activeName: activeProfileName })}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              autoFocus
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl surface-alt text-xs font-bold min-h-11"
            >
              {t('modal.import.cancel')}
            </button>
            <button
              type="submit"
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold min-h-11 ${
                payload.scope === 'all' || !canAddSlot || singleMode === 'overwrite-active'
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'btn-accent'
              }`}
            >
              {payload.scope === 'all'
                ? t('modal.import.confirmAll')
                : t('modal.import.confirmSingle')}
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
