import { AlertCircle, CheckCircle2, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import type { Confirmation } from '../ConfirmDialog';
import { card, errorMessage, eyebrow, pillButton } from '../ui';
import type { Run } from './types';

// The server checks this too. Checking here saves sending a file it will refuse.
const MAX_FILE_MB = 10;

type FilesCardProps = { project: api.Project | null; run: Run; onConfirm: (confirmation: Confirmation) => void };
type Status = { kind: 'idle' | 'uploading' | 'done' | 'error'; text: string };

export function FilesCard({ project, run, onConfirm }: FilesCardProps) {
  const projectId = project?.id ?? null;
  const [files, setFiles] = useState<api.ProjectFile[] | null>(null);
  const [listError, setListError] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle', text: '' });
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const chooseRef = useRef<HTMLButtonElement | null>(null);
  const uploading = status.kind === 'uploading';

  const loadFiles = useCallback(async () => {
    if (!projectId) return;
    setListError('');
    try {
      setFiles(await run((token) => api.listFiles(token, projectId)));
    } catch (error) {
      setListError(errorMessage(error));
    }
  }, [projectId, run]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const upload = async (file: File | undefined) => {
    if (!file || uploading) return;
    const refuse = (text: string) => setStatus({ kind: 'error', text });
    if (!projectId) return refuse('Create a project before uploading.');
    if (!/\.(pdf|txt|json|md)$/i.test(file.name)) return refuse('Only PDF, TXT, JSON, and MD files are accepted.');
    if (file.size > MAX_FILE_MB * 1024 * 1024) return refuse(`Files can be up to ${MAX_FILE_MB} MB.`);

    setStatus({ kind: 'uploading', text: `Uploading ${file.name}...` });
    try {
      setStatus({ kind: 'done', text: await run((token) => api.uploadFile(token, projectId, file)) });
    } catch (error) {
      refuse(errorMessage(error));
    }
    await loadFiles();
  };

  const confirmDelete = (name: string, trigger: HTMLElement) => {
    if (!projectId) return;
    onConfirm({
      title: `Delete ${name}?`,
      body: 'Chat and the API will stop using this file. You can upload it again later.',
      action: 'Delete File',
      trigger,
      fallback: chooseRef.current,
      onConfirm: async () => {
        await run((token) => api.deleteFile(token, projectId, name));
        setStatus({ kind: 'done', text: `${name} was deleted.` });
        await loadFiles();
      },
    });
  };

  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <div className={eyebrow}>Knowledge base</div>
          <h2 className="mt-1 text-2xl font-semibold text-white">Files</h2>
          {project ? <p className="mt-1 break-words text-sm text-slate-400">Adding to {project.name}</p> : null}
        </div>
      </div>

      <div
        onClick={() => project && inputRef.current?.click()}
        onDragOver={(event) => {
          // Always handled, so that a dropped file never replaces the page.
          event.preventDefault();
          setDragActive(Boolean(project));
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          void upload(event.dataTransfer.files[0]);
        }}
        className={`mt-5 rounded-[1.75rem] border border-dashed p-6 text-center transition-[border-color,background-color] duration-150 ${
          !project
            ? 'cursor-not-allowed border-white/15 bg-black/20'
            : dragActive
              ? 'cursor-pointer border-teal bg-teal/10'
              : 'cursor-pointer border-teal/30 bg-black/40 hover:border-teal/60 hover:bg-black/55'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.json,.md"
          aria-label="File to upload"
          disabled={!project}
          className="hidden"
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ''; // allow choosing the same file again
            void upload(file);
          }}
        />
        <UploadCloud className={`mx-auto h-8 w-8 ${project ? 'text-teal-light' : 'text-slate-400'}`} />
        <p className="mt-3 text-lg font-semibold text-white">{project ? 'Drop a file here' : 'Create a project first'}</p>
        <p className="mt-2 text-sm text-slate-400">
          {project
            ? `PDF, TXT, JSON, or MD, up to ${MAX_FILE_MB} MB. A file with the same name is replaced.`
            : 'Every file belongs to a project. You can upload once you have one.'}
        </p>
        <button
          type="button"
          ref={chooseRef}
          disabled={uploading || !project}
          onClick={(event) => {
            event.stopPropagation();
            inputRef.current?.click();
          }}
          className={`${pillButton} mt-4`}
        >
          <UploadCloud className="h-4 w-4" />
          Choose file
        </button>
      </div>

      <div role="status">
        {status.kind !== 'idle' ? (
          <div
            className={`mt-4 flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm ${
              status.kind === 'error' ? 'border-coral/30 bg-coral/10 text-coral' : 'border-teal/30 bg-teal/10 text-teal-light'
            }`}
          >
            {uploading ? (
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
            ) : status.kind === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 break-words">{status.text}</span>
          </div>
        ) : null}
      </div>

      {listError ? (
        <div role="alert" className="mt-4 text-sm text-coral">
          <p>{listError}</p>
          <button onClick={() => void loadFiles()} className={`${pillButton} mt-2`}>
            Try again
          </button>
        </div>
      ) : files?.length ? (
        <ul aria-label="Files in this project" className="mt-4 max-h-72 divide-y divide-white/10 overflow-y-auto rounded-2xl border border-white/10 bg-black/20">
          {files.map((file) => (
            <li key={file.name} className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-slate-200">
              <span className="min-w-0 break-words">{file.name}</span>
              <button
                onClick={(event) => confirmDelete(file.name, event.currentTarget)}
                aria-label={`Delete file ${file.name}`}
                className="pressable inline-flex min-w-11 shrink-0 items-center justify-center rounded-full p-2 text-slate-300 hover:text-coral"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : project ? (
        <p className="mt-4 text-sm text-slate-400">{files ? 'No files yet.' : 'Loading files…'}</p>
      ) : null}
    </div>
  );
}
