import { useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';
import { STRINGS } from '../strings';
import { LiquidGlassActionButton } from './LiquidGlassComponents';

interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  icon?: LucideIcon;
  onDismiss: () => void;
  onConfirm: () => void;
  confirmTestId?: string;
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  icon: Icon,
  onDismiss,
  onConfirm,
  confirmTestId,
}: ConfirmDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] rounded-[26px] border border-[#FF5A4E]/60 bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom p-[22px] shadow-2xl shadow-black/70"
      >
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-6 w-6 shrink-0 text-rose-error" aria-hidden="true" />}
          <h2
            id="confirm-dialog-title"
            className="font-mono text-[18px] leading-6 font-semibold text-ink-primary"
          >
            {title}
          </h2>
        </div>
        <p className="mt-2.5 font-sans text-[13.5px] leading-[19px] text-ink-secondary">{body}</p>
        <div className="mt-5 flex items-center gap-2.5">
          <LiquidGlassActionButton
            text={STRINGS.actionCancel}
            onClick={onDismiss}
            filled={false}
            tone="muted"
            className="flex-1"
          />
          <LiquidGlassActionButton
            text={confirmLabel}
            onClick={onConfirm}
            filled
            tone="rose"
            className="flex-1"
            testId={confirmTestId}
          />
        </div>
      </div>
    </div>
  );
}
