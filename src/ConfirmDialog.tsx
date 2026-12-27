import { useRef, useState } from 'react';
import { Dialog } from './Dialog';
import { dialogPanel, errorMessage } from './ui';

export type Confirmation = {
  title: string;
  body: string;
  action: string;
  trigger: HTMLElement;
  /** Gets focus afterwards if the trigger has gone. */
  fallback?: HTMLElement | null;
  /** May return something to do once this dialog has closed, such as opening another. */
  onConfirm: () => Promise<void | (() => void)>;
};

type ConfirmDialogProps = { open: boolean; confirmation: Confirmation | null; onClose: () => void };

/** Asks before doing something that cannot be undone. Stays open if it fails. */
export function ConfirmDialog({ open, confirmation, onClose }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    if (loading) return;
    setError('');
    onClose();
  };

  const confirm = async () => {
    if (!confirmation || loading) return;
    setLoading(true);
    setError('');
    try {
      const next = await confirmation.onConfirm();
      onClose();
      next?.();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      labelledBy="confirm-title"
      trigger={confirmation?.trigger ?? null}
      fallback={confirmation?.fallback}
      initialFocusRef={cancelRef}
      className={`${dialogPanel} max-w-md p-6 sm:p-8`}
    >
      <h2 id="confirm-title" className="break-words text-2xl font-bold text-white">
        {confirmation?.title}
      </h2>
      <p className="mt-3 leading-relaxed text-slate-300">{confirmation?.body}</p>
      {error ? (
        <p role="alert" className="mt-4 text-sm text-coral">
          {error}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button ref={cancelRef} onClick={close} className="pressable rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-white hover:bg-white/5">
          Cancel
        </button>
        <button
          onClick={() => void confirm()}
          disabled={loading}
          className="pressable rounded-full bg-coral px-5 py-2 text-sm font-semibold text-black hover:bg-[#ff7f50] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Please wait...' : confirmation?.action}
        </button>
      </div>
    </Dialog>
  );
}
