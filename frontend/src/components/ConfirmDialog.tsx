interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
  confirmDisabled?: boolean;
  customContent?: React.ReactNode;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  danger = false,
  confirmDisabled = false,
  customContent,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-2xl border border-parchment-200 bg-parchment-50 p-6 shadow-2xl">
        <h3 className="font-display text-d-title font-semibold text-ink-800">{title}</h3>
        <p className="mt-2 text-d-body text-ink-600">{message}</p>
        {customContent && <div className="mt-4">{customContent}</div>}
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={onCancel} className="btn-ghost flex-1 py-2 text-d-label">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirmDisabled}
            className={`flex-1 py-2 text-d-label font-medium text-parchment-50 transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              danger
                ? 'rounded-full bg-red-600 px-6 hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400'
                : 'btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
