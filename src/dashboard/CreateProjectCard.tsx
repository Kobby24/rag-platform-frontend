import { Loader2, Plus } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { errorMessage, input, primaryButton } from '../ui';
import type { Run } from './types';

type CreateProjectCardProps = { run: Run; onCreated: (project: api.NewProject) => void; first: boolean };

export function CreateProjectCard({ run, onCreated, first }: CreateProjectCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Opened with the New project button, so continue from there.
  useEffect(() => {
    if (!first) inputRef.current?.focus();
  }, [first]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter a project name.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      onCreated(await run((token) => api.createProject(token, name.trim())));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <label htmlFor="project-name" className="mb-2 block text-sm text-slate-300">
          {first ? 'Name your first project' : 'Name the new project'}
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
      <button type="submit" disabled={loading} className={`${primaryButton} sm:mt-7 sm:w-auto sm:px-6`}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        {loading ? 'Creating...' : 'Create Project'}
      </button>
    </form>
  );
}
