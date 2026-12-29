import { useId } from 'react';
import { useTranslation } from '../i18n';
import { ModalDialog } from './ModalDialog';

interface ResetConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({ open, onCancel, onConfirm }: ResetConfirmModalProps) {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <ModalDialog
      open={open}
      onClose={onCancel}
      labelledBy={titleId}
      lightDismiss
      maxWidthClass="max-w-sm"
    >
      <div className="surface rounded-2xl w-full p-5 space-y-4 shadow-2xl">
        <h1 id={titleId} className="font-extrabold text-base">
          {t('modal.reset.title')}
        </h1>
        <p className="text-xs text-muted">{t('modal.reset.desc')}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="px-4 py-2 rounded-xl surface-alt text-xs font-bold"
          >
            {t('modal.reset.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
          >
            {t('modal.reset.confirm')}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
