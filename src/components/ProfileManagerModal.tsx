import { Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { FEATURED_POEMS, getPartnerPoem } from '../data/poems';
import { getCollectedCount, getRankInfo } from '../domain/progression';
import { useTranslation } from '../i18n';
import { MAX_PROFILE_NAME_LENGTH, MAX_PROFILES } from '../storage/migration';
import type { CreateProfileInput, UpdateProfileMetaInput } from '../storage/storageRepository';
import type { Poem, ProfileData } from '../types/models';
import { ModalDialog } from './ModalDialog';
import { PoetAvatar } from './PoetAvatar';

type ModalStep = 'list' | 'create' | 'edit' | 'delete-confirm';

interface ProfileManagerModalProps {
  open: boolean;
  profiles: readonly ProfileData[];
  activeProfileId: string;
  onClose: () => void;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (input: CreateProfileInput) => void;
  onUpdateProfileMeta: (profileId: string, patch: UpdateProfileMetaInput) => void;
  onDeleteProfile: (profileId: string) => void;
}

function formatShortDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '--';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

export function ProfileManagerModal({
  open,
  profiles,
  activeProfileId,
  onClose,
  onSwitchProfile,
  onCreateProfile,
  onUpdateProfileMeta,
  onDeleteProfile,
}: ProfileManagerModalProps) {
  const { t } = useTranslation();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const nameInputId = `${baseId}-name`;
  const nameHintId = `${baseId}-name-hint`;
  const nameErrorId = `${baseId}-name-err`;

  const [step, setStep] = useState<ModalStep>('list');
  const [targetProfileId, setTargetProfileId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftPartnerId, setDraftPartnerId] = useState<number>(17);
  const [nameTouched, setNameTouched] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const deleteCancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      setStep('list');
      setTargetProfileId(null);
      setNameError(null);
      setNameTouched(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (step === 'create' || step === 'edit') {
      nameInputRef.current?.focus();
    } else if (step === 'delete-confirm') {
      deleteCancelBtnRef.current?.focus();
    }
  }, [open, step]);

  const targetProfile = useMemo(
    () => profiles.find((p) => p.meta.id === targetProfileId) ?? null,
    [profiles, targetProfileId],
  );

  const candidatePoets: readonly Poem[] = useMemo(() => {
    if (step === 'edit' && targetProfile) {
      const currentPartner = getPartnerPoem(targetProfile.settings.partnerPoemId);
      const inFeatured = FEATURED_POEMS.some((p) => p.id === currentPartner.id);
      if (!inFeatured) {
        return [currentPartner, ...FEATURED_POEMS];
      }
    }
    return FEATURED_POEMS;
  }, [step, targetProfile]);

  const openCreateForm = () => {
    const nextIdx = profiles.length + 1;
    const defaultPoet = FEATURED_POEMS[profiles.length % FEATURED_POEMS.length];
    setTargetProfileId(null);
    setDraftName(t('profile.defaultName', { n: nextIdx }));
    setDraftPartnerId(defaultPoet?.id ?? 17);
    setNameTouched(false);
    setNameError(null);
    setStep('create');
  };

  const openEditForm = (prof: ProfileData) => {
    setTargetProfileId(prof.meta.id);
    setDraftName(prof.meta.name);
    setDraftPartnerId(prof.settings.partnerPoemId);
    setNameTouched(false);
    setNameError(null);
    setStep('edit');
  };

  const openDeleteConfirm = (prof: ProfileData) => {
    if (profiles.length <= 1) return;
    setTargetProfileId(prof.meta.id);
    setStep('delete-confirm');
  };

  const validateDraftName = (val: string): boolean => {
    if (val.trim().length === 0) {
      setNameError(t('modal.profile.nameRequiredError'));
      return false;
    }
    setNameError(null);
    return true;
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setNameTouched(true);
    if (!validateDraftName(draftName)) {
      nameInputRef.current?.focus();
      return;
    }

    const trimmed = draftName.trim().slice(0, MAX_PROFILE_NAME_LENGTH);
    if (step === 'create') {
      onCreateProfile({ name: trimmed, partnerPoemId: draftPartnerId });
    } else if (step === 'edit' && targetProfile) {
      onUpdateProfileMeta(targetProfile.meta.id, {
        name: trimmed,
        partnerPoemId: draftPartnerId,
      });
      setStep('list');
    }
  };

  const handleConfirmDelete = () => {
    if (!targetProfile || profiles.length <= 1) {
      setStep('list');
      return;
    }
    onDeleteProfile(targetProfile.meta.id);
    setTargetProfileId(null);
    setStep('list');
  };

  const remainSlots = Math.max(0, MAX_PROFILES - profiles.length);
  const canDeleteAny = profiles.length > 1;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      lightDismiss={step === 'list'}
      maxWidthClass="max-w-lg"
    >
      <div className="surface rounded-2xl w-full p-4 sm:p-5 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {step === 'list' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1
                  id={titleId}
                  className="font-extrabold text-base sm:text-lg flex items-center gap-2"
                >
                  <Users aria-hidden="true" className="w-5 h-5 text-accent shrink-0" />
                  {t('modal.profile.title', { count: profiles.length, max: MAX_PROFILES })}
                </h1>
                <p className="text-xs text-muted mt-1 leading-relaxed">{t('modal.profile.desc')}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('modal.poem.closeAria')}
                className="w-10 h-10 rounded-xl surface-alt hover:opacity-80 transition shrink-0 flex items-center justify-center"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {profiles.map((prof) => {
                const isActive = prof.meta.id === activeProfileId;
                const partner = getPartnerPoem(prof.settings.partnerPoemId);
                const rank = getRankInfo(prof.progression.xp);
                const collected = getCollectedCount(prof.matchStats.perPoem);

                return (
                  <div
                    key={prof.meta.id}
                    className={`rounded-2xl p-2.5 sm:p-3 border-2 transition flex items-center justify-between gap-2 ${
                      isActive
                        ? 'border-accent bg-accent-soft shadow-sm'
                        : 'surface-alt border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      autoFocus={isActive}
                      onClick={() => onSwitchProfile(prof.meta.id)}
                      className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left rounded-xl p-1 hover:opacity-90 transition cursor-pointer"
                    >
                      <PoetAvatar
                        poem={partner}
                        sizeClass="w-11 h-11"
                        shapeClass="rounded-xl"
                        textSizeClass="text-base"
                        alt=""
                        className="border border-amber-400/70 shadow-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-sm truncate max-w-[9.5rem] sm:max-w-[14rem]">
                            {prof.meta.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold surface">
                            {t(`rank.${rank.current.id}.label`)} Lv.{rank.level}
                          </span>
                          {isActive ? (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold btn-accent">
                              <Check aria-hidden="true" className="w-3 h-3" />
                              {t('modal.profile.activeBadge')}
                            </span>
                          ) : (
                            <span className="text-[10px] font-extrabold text-accent">
                              {t('modal.profile.switchAction')} →
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5 truncate">
                          {t('modal.profile.summary', {
                            games: prof.matchStats.totalGames,
                            collected,
                            date: formatShortDate(prof.meta.createdAt),
                          })}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(prof)}
                        aria-label={t('modal.profile.editAria', { name: prof.meta.name })}
                        title={t('modal.profile.editAction')}
                        className="p-2 rounded-xl surface hover:opacity-80 transition min-w-10 min-h-10 flex items-center justify-center"
                      >
                        <Pencil aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!canDeleteAny}
                        onClick={() => openDeleteConfirm(prof)}
                        aria-label={t('modal.profile.deleteAria', { name: prof.meta.name })}
                        title={
                          canDeleteAny
                            ? t('modal.profile.deleteAction')
                            : t('modal.profile.lastCannotDelete')
                        }
                        className={`p-2 rounded-xl transition min-w-10 min-h-10 flex items-center justify-center ${
                          canDeleteAny
                            ? 'surface text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                            : 'surface opacity-35 cursor-not-allowed'
                        }`}
                      >
                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {!canDeleteAny && (
              <p className="text-[11px] text-muted text-right">
                ※{t('modal.profile.lastCannotDelete')}
              </p>
            )}

            <div className="pt-1">
              {remainSlots > 0 ? (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="w-full py-3 px-4 rounded-xl btn-accent text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm min-h-12"
                >
                  <Plus aria-hidden="true" className="w-4 h-4" />
                  {t('modal.profile.addBtn', { remain: remainSlots })}
                </button>
              ) : (
                <div className="surface-alt rounded-xl p-3 text-center text-xs font-bold text-muted">
                  {t('modal.profile.maxReachedNote')}
                </div>
              )}
            </div>
          </>
        )}

        {(step === 'create' || step === 'edit') && (
          <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h1 id={titleId} className="font-extrabold text-base sm:text-lg">
                {step === 'create'
                  ? t('modal.profile.createHeading')
                  : t('modal.profile.editHeading')}
              </h1>
              <button
                type="button"
                onClick={() => setStep('list')}
                aria-label={t('modal.poem.closeAria')}
                className="w-10 h-10 rounded-xl surface-alt hover:opacity-80 transition flex items-center justify-center"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={nameInputId} className="block text-xs font-extrabold">
                {t('modal.profile.nameLabel')} <span aria-hidden="true">*</span>
              </label>
              <input
                ref={nameInputRef}
                id={nameInputId}
                name="profileName"
                type="text"
                value={draftName}
                maxLength={MAX_PROFILE_NAME_LENGTH}
                required
                enterKeyHint="done"
                placeholder={t('modal.profile.namePlaceholder')}
                aria-invalid={nameError ? 'true' : undefined}
                aria-describedby={nameError ? `${nameHintId} ${nameErrorId}` : nameHintId}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setDraftName(nextVal);
                  if (nameError && nextVal.trim().length > 0) {
                    setNameError(null);
                  }
                }}
                onBlur={() => {
                  if (nameTouched) {
                    validateDraftName(draftName);
                  } else {
                    setNameTouched(true);
                    if (draftName.trim().length === 0) {
                      validateDraftName(draftName);
                    }
                  }
                }}
                className="w-full rounded-xl surface-alt px-3.5 py-2.5 text-base font-bold min-h-12"
              />
              <p id={nameHintId} className="text-[11px] text-muted">
                {t('modal.profile.nameHint')}
              </p>
              {nameError && (
                <p
                  id={nameErrorId}
                  role="alert"
                  className="text-xs font-extrabold text-rose-600 dark:text-rose-400"
                >
                  {nameError}
                </p>
              )}
            </div>

            <fieldset className="border-0 p-0 m-0 min-w-0 space-y-2">
              <legend className="text-xs font-extrabold mb-1.5">
                {t('modal.profile.partnerLegend')}
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {candidatePoets.map((poet) => {
                  const radioId = `${baseId}-poet-${poet.id}`;
                  const checked = draftPartnerId === poet.id;
                  return (
                    <div key={poet.id} className="relative">
                      <input
                        id={radioId}
                        type="radio"
                        name="partnerPoemId"
                        value={poet.id}
                        checked={checked}
                        onChange={() => setDraftPartnerId(poet.id)}
                        className="sr-only peer"
                      />
                      <label
                        htmlFor={radioId}
                        className={`cursor-pointer rounded-xl p-2 border-2 flex items-center gap-2 transition min-h-12 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1 ${
                          checked
                            ? 'border-accent bg-accent-soft shadow-sm'
                            : 'surface-alt border-transparent hover:opacity-85'
                        }`}
                      >
                        <PoetAvatar
                          poem={poet}
                          sizeClass="w-8 h-8"
                          shapeClass="rounded-lg"
                          textSizeClass="text-xs"
                          alt=""
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-extrabold truncate">
                            {poet.author}
                          </span>
                          <span className="block text-[9px] text-muted truncate">
                            {poet.hasArt
                              ? poet.rarity
                              : t('modal.profile.currentZukanPartnerBadge')}
                          </span>
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep('list')}
                className="px-4 py-2.5 rounded-xl surface-alt text-xs font-bold min-h-11"
              >
                {t('modal.profile.cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl btn-accent text-xs font-extrabold shadow-sm min-h-11"
              >
                {step === 'create'
                  ? t('modal.profile.createSubmit')
                  : t('modal.profile.saveSubmit')}
              </button>
            </div>
          </form>
        )}

        {step === 'delete-confirm' && targetProfile && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <PoetAvatar
                poem={getPartnerPoem(targetProfile.settings.partnerPoemId)}
                sizeClass="w-11 h-11"
                shapeClass="rounded-xl"
                alt=""
              />
              <h1 id={titleId} className="font-extrabold text-base">
                {t('modal.profile.deleteConfirmHeading', { name: targetProfile.meta.name })}
              </h1>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              {t('modal.profile.deleteConfirmDesc', {
                games: targetProfile.matchStats.totalGames,
                collected: getCollectedCount(targetProfile.matchStats.perPoem),
              })}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                ref={deleteCancelBtnRef}
                type="button"
                onClick={() => setStep('list')}
                className="px-4 py-2.5 rounded-xl surface-alt text-xs font-bold min-h-11"
              >
                {t('modal.profile.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold hover:bg-rose-700 transition min-h-11"
              >
                {t('modal.profile.deleteConfirmBtn')}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
