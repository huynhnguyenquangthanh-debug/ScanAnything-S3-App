import { useEffect, useState, type FormEvent } from 'react';
import { Router, Tag } from 'lucide-react';
import type { AliasDialogState } from '../data/models';
import { isValidAliasName, isValidMac, MAX_ALIAS_LENGTH } from '../data/urlValidator';
import { STRINGS } from '../strings';
import { LiquidGlassActionButton, LiquidGlassTextField } from './LiquidGlassComponents';

interface AliasDialogProps {
  state: AliasDialogState;
  onDismiss: () => void;
  onConfirm: (mac: string, name: string) => void;
}

export function AliasDialog({ state, onDismiss, onConfirm }: AliasDialogProps) {
  const [mac, setMac] = useState(state.initialMac);
  const [name, setName] = useState(state.initialName);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    setMac(state.initialMac);
    setName(state.initialName);
    setShowErrors(false);
  }, [state.initialMac, state.initialName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !state.isSaving) onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss, state.isSaving]);

  const macValid = isValidMac(mac);
  const nameValid = isValidAliasName(name);

  const attemptSave = (e?: FormEvent) => {
    e?.preventDefault();
    setShowErrors(true);
    if (macValid && nameValid) {
      onConfirm(mac, name);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alias-dialog-title"
      onClick={() => {
        if (!state.isSaving) onDismiss();
      }}
    >
      <form
        onSubmit={attemptSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-[28px] border border-[#FFF6E9]/[0.16] bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom p-[22px] shadow-2xl shadow-black/70"
      >
        <h2
          id="alias-dialog-title"
          className="font-mono text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink-primary"
        >
          {state.isMacEditable ? STRINGS.aliasDialogAddTitle : STRINGS.aliasDialogEditTitle}
        </h2>

        <div className="mt-4">
          <label
            htmlFor="alias-mac-field"
            className="block font-mono text-[12px] leading-4 font-medium tracking-[0.2px] text-ink-secondary"
          >
            {STRINGS.aliasMacLabel}
          </label>
          <LiquidGlassTextField
            id="alias-mac-field"
            testId="alias_mac_input"
            value={mac}
            onChange={(val) => setMac(val.toUpperCase().slice(0, 17))}
            placeholder={STRINGS.aliasMacPlaceholder}
            icon={Router}
            enabled={state.isMacEditable && !state.isSaving}
            isError={showErrors && !macValid}
            mono
            maxLength={17}
            className="mt-1.5 w-full"
          />
          {showErrors && !macValid && (
            <p className="mt-1 font-sans text-[12px] leading-4 text-rose-error">
              {STRINGS.aliasMacError}
            </p>
          )}
        </div>

        <div className="mt-3.5">
          <label
            htmlFor="alias-name-field"
            className="block font-mono text-[12px] leading-4 font-medium tracking-[0.2px] text-ink-secondary"
          >
            {STRINGS.aliasNameLabel}
          </label>
          <LiquidGlassTextField
            id="alias-name-field"
            testId="alias_name_input"
            value={name}
            onChange={(val) => {
              if (val.length <= MAX_ALIAS_LENGTH) setName(val);
            }}
            placeholder={STRINGS.aliasNamePlaceholder}
            icon={Tag}
            enabled={!state.isSaving}
            isError={showErrors && !nameValid}
            maxLength={MAX_ALIAS_LENGTH}
            className="mt-1.5 w-full"
          />
          {showErrors && !nameValid && (
            <p className="mt-1 font-sans text-[12px] leading-4 text-rose-error">
              {STRINGS.aliasNameError}
            </p>
          )}
        </div>

        <div className="mt-[22px] flex items-center gap-2.5">
          <LiquidGlassActionButton
            text={STRINGS.actionCancel}
            onClick={onDismiss}
            enabled={!state.isSaving}
            filled={false}
            tone="muted"
            className="flex-1"
            testId="alias_cancel_button"
          />
          <LiquidGlassActionButton
            type="submit"
            text={STRINGS.actionSave}
            isLoading={state.isSaving}
            filled
            tone="cyan"
            className="flex-1"
            testId="alias_save_button"
          />
        </div>
      </form>
    </div>
  );
}
