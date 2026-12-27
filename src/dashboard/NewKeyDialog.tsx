import { Check, ClipboardCopy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NewProject } from '../api';
import { Dialog } from '../Dialog';
import { dialogPanel, pillButton } from '../ui';

type NewKeyDialogProps = { project: NewProject | null; trigger: HTMLElement | null; onClose: () => void };

/** The only time a key can be seen, so clicking outside does not close it. */
export function NewKeyDialog({ project, trigger, onClose }: NewKeyDialogProps) {
  const copyRef = useRef<HTMLButtonElement | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => setStatus(''), [project]);

  const copy = async () => {
    if (!project) return;
    try {
      await navigator.clipboard.writeText(project.apiKey);
      setStatus('Copied.');
    } catch {
      setStatus('Your browser blocked copying. Select the key and copy it yourself.');
    }
  };

  return (
    <Dialog
      open={project !== null}
      onClose={() => setStatus('Save the key, then choose Done.')}
      labelledBy="new-key-title"
      trigger={trigger}
      initialFocusRef={copyRef}
      className={`${dialogPanel} max-w-lg p-6 sm:p-8`}
    >
      <h2 id="new-key-title" className="break-words text-2xl font-bold text-white">
        Save the key for {project?.name}
      </h2>
      <p className="mt-3 leading-relaxed text-slate-300">
        This is the only time the key is shown, because we do not keep a readable copy. Store it somewhere safe. If you lose it, replace it from your
        project list.
      </p>
      <code className="mt-5 block break-all rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-sm text-white">{project?.apiKey}</code>
      <p role="status" className="mt-3 min-h-5 text-sm text-teal-light">
        {status}
      </p>
      <div className="mt-3 flex flex-wrap justify-end gap-3">
        <button ref={copyRef} onClick={() => void copy()} className={pillButton}>
          <ClipboardCopy className="h-4 w-4" />
          Copy key
        </button>
        <button onClick={onClose} className="pressable inline-flex items-center gap-2 rounded-full bg-teal px-5 py-2 text-sm font-semibold text-white hover:bg-teal-dark">
          <Check className="h-4 w-4" />
          Done
        </button>
      </div>
    </Dialog>
  );
}
