import { Loader2, Plus } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import * as api from '../api';
import { card, errorMessage, eyebrow, input, primaryButton } from '../ui';
import type { Run } from './types';

type CreateProjectCardProps = { run: Run; onCreated: (project: api.NewProject, trigger: HTMLElement | null) => void };

export function CreateProjectCard({ run, onCreated }: CreateProjectCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter a project name.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      onCreated(await run((token) => api.createProject(token, name.trim())), inputRef.current);
      setName('');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={card}>
      <div className={eyebrow}>New project</div>
      <h2 className="mt-1 text-2xl font-semibold text-white">Create a project</h2>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="project-name" className="mb-2 block text-sm text-slate-300">
            Project Name
          </label>
          <input
            id="project-name"
            ref={inputRef}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError('');
            }}
            maxLength={80}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'project-name-error' : undefined}
            className={input}
            placeholder="Acme AI Assistant"
          />
          {error ? (
            <p id="project-name-error" role="alert" className="mt-2 text-sm text-coral">
              {error}
            </p>
          ) : null}
        </div>
        <button type="submit" disabled={loading} className={primaryButton}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {loading ? 'Creating...' : 'Create Project'}
        </button>
      </form>
    </div>
  );
}
