import { useId } from 'react';
import type { ResetModalMode } from '../hooks/useKarutaApp';
import { useTranslation } from '../i18n';
import { ModalDialog } from './ModalDialog';

interface ResetConfirmModalProps {
  mode: ResetModalMode;
  activeProfileName: string;
  profileCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({
  mode,
  activeProfileName,
  profileCount,
  onCancel,
  onConfirm,
}: ResetConfirmModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const isAll = mode === 'all';

  return (
    <ModalDialog
      open={mode !== null}
      onClose={onCancel}
      labelledBy={titleId}
      lightDismiss
      maxWidthClass="max-w-sm"
    >
      <div className="surface rounded-2xl w-full p-5 space-y-4 shadow-2xl">
        <h1 id={titleId} className="font-extrabold text-base">
          {isAll
            ? t('modal.reset.allTitle')
            : t('modal.reset.profileTitle', { name: activeProfileName })}
        </h1>
        <p className="text-xs text-muted leading-relaxed">
          {isAll
            ? t('modal.reset.allDesc', { count: profileCount })
            : t('modal.reset.profileDesc', { name: activeProfileName })}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl surface-alt text-xs font-bold min-h-11"
          >
            {t('modal.reset.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold hover:bg-rose-700 transition min-h-11"
          >
            {isAll ? t('modal.reset.allConfirm') : t('modal.reset.profileConfirm')}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
