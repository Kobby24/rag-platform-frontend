import { Plus } from 'lucide-react';
import { RefObject, useState } from 'react';
import type { NewProject, Project } from '../api';
import { card, pillButton } from '../ui';
import { CreateProjectCard } from './CreateProjectCard';
import type { Run } from './types';

export type ProjectsStatus = 'loading' | 'ready' | 'error';

type ProjectListProps = {
  projects: Project[];
  status: ProjectsStatus;
  error: string;
  active: Project | null;
  run: Run;
  newButtonRef: RefObject<HTMLButtonElement>;
  onRetry: () => void;
  onUse: (id: string) => void;
  onCreated: (project: NewProject) => void;
  onReplaceKey: (project: Project, trigger: HTMLElement) => void;
  onDelete: (project: Project, trigger: HTMLElement) => void;
};

/** Chooses the project that the rest of the dashboard works on. */
export function ProjectList(props: ProjectListProps) {
  const { projects, status, error, active, run, newButtonRef, onRetry, onUse, onCreated, onReplaceKey, onDelete } = props;
  const [creating, setCreating] = useState(false);
  const empty = status === 'ready' && projects.length === 0;

  return (
    <section aria-labelledby="projects-title" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="projects-title" className="text-2xl font-bold tracking-tight text-white">
          Projects
        </h1>
        {projects.length ? (
          <button ref={newButtonRef} onClick={() => setCreating((current) => !current)} aria-expanded={creating} className={pillButton}>
            <Plus className={`h-4 w-4 transition-transform duration-150 ${creating ? 'rotate-45' : ''}`} />
            {creating ? 'Cancel' : 'New project'}
          </button>
        ) : null}
      </div>

      {status === 'error' ? (
        <div role="alert" className="mt-4 rounded-2xl border border-coral/30 bg-coral/10 px-4 py-4 text-sm text-coral">
          <p>Your projects could not be loaded. {error}</p>
          <button onClick={onRetry} className="pressable mt-3 rounded-full border border-coral/40 px-4 py-2 text-sm text-white hover:bg-white/5">
            Try again
          </button>
        </div>
      ) : null}
      {status === 'loading' && !projects.length ? (
        <p role="status" className="mt-4 text-sm text-slate-400">
          Loading your projects…
        </p>
      ) : null}
      {empty ? (
        <p className="mb-5 mt-2 max-w-2xl leading-relaxed text-slate-300">
          A project holds a set of files and has its own API key. Create one, add files, then ask about them.
        </p>
      ) : null}

      {empty || (creating && projects.length) ? (
        <div className={empty ? '' : 'mt-4'}>
          <CreateProjectCard
            run={run}
            first={empty}
            onCreated={(project) => {
              setCreating(false);
              onCreated(project);
            }}
          />
        </div>
      ) : null}

      {active ? (
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <ul aria-label="Choose a project" className="flex min-w-0 flex-wrap gap-2">
            {projects.map((project) => {
              const inUse = project.id === active.id;
              return (
                <li key={project.id} className="min-w-0 max-w-full">
                  <button
                    onClick={() => onUse(project.id)}
                    aria-pressed={inUse}
                    title={project.name}
                    className={`pressable max-w-full truncate rounded-full border px-4 py-2 text-sm font-semibold sm:max-w-xs ${
                      inUse ? 'border-teal bg-teal/25 text-white' : 'border-white/10 text-slate-300 hover:border-teal/50 hover:text-white'
                    }`}
                  >
                    {project.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button onClick={(event) => onReplaceKey(active, event.currentTarget)} aria-label={`Replace key for ${active.name}`} className={pillButton}>
              Replace key
            </button>
            <button
              onClick={(event) => onDelete(active, event.currentTarget)}
              aria-label={`Delete ${active.name}`}
              className="pressable inline-flex items-center rounded-full border border-white/10 px-3 py-2 text-sm text-slate-200 hover:border-coral"
            >
              Delete project
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
