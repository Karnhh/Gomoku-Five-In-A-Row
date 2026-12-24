import { useLang } from '../i18n/index.tsx';

type ConfirmActionsProps = {
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  disabled?: boolean;
};

/** Keep the safe choice first in both visual and keyboard order, even when the buttons wrap. */
export default function ConfirmActions({
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  disabled,
}: ConfirmActionsProps) {
  const { t } = useLang();
  return (
    <div className="confirm-actions">
      <button type="button" className="btn" data-dialog-cancel="" disabled={disabled} onClick={onCancel}>
        {cancelLabel ?? t('common.cancel')}
      </button>
      <button type="button" className="btn primary" disabled={disabled} onClick={onConfirm}>
        {confirmLabel}
      </button>
    </div>
  );
}
