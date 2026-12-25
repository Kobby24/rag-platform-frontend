import type { Project } from '../api';
import { card, eyebrow } from '../ui';

export type ProjectsStatus = 'loading' | 'ready' | 'error';

type ProjectListProps = {
  projects: Project[];
  status: ProjectsStatus;
  error: string;
  activeId: string | null;
  onRetry: () => void;
  onUse: (id: string) => void;
  onReplaceKey: (project: Project, trigger: HTMLElement) => void;
  onDelete: (project: Project, trigger: HTMLElement) => void;
};

const action = 'pressable rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200';

export function ProjectList({ projects, status, error, activeId, onRetry, onUse, onReplaceKey, onDelete }: ProjectListProps) {
  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <div>
          <div className={eyebrow}>Your account</div>
          <h2 className="mt-1 text-2xl font-semibold text-white">Projects</h2>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">{projects.length} saved</div>
      </div>

      {status === 'error' ? (
        <div role="alert" className="mt-5 rounded-2xl border border-coral/30 bg-coral/10 px-4 py-4 text-sm text-coral">
          <p>Your projects could not be loaded. {error}</p>
          <button onClick={onRetry} className="pressable mt-3 rounded-full border border-coral/40 px-4 py-2 text-sm text-white hover:bg-white/5">
            Try again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <p role="status" className="mt-5 rounded-2xl border border-white/10 bg-black/20 px-4 py-4 text-sm text-slate-400">
          {status === 'loading' ? 'Loading your projects…' : 'No projects yet. Create one above to get started.'}
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
          {projects.map((project) => {
            const inUse = project.id === activeId;
            return (
              <li key={project.id} className={`px-4 py-4 ${inUse ? 'bg-teal/10' : ''}`}>
                <div className="break-words font-semibold text-white">{project.name}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => onUse(project.id)}
                    disabled={inUse}
                    aria-label={inUse ? `${project.name} is in use` : `Use ${project.name}`}
                    className={`${action} hover:border-teal/50 disabled:cursor-default disabled:border-teal/60 disabled:text-teal-light`}
                  >
                    {inUse ? 'In use' : 'Use'}
                  </button>
                  <button
                    onClick={(event) => onReplaceKey(project, event.currentTarget)}
                    aria-label={`Replace key for ${project.name}`}
                    className={`${action} hover:border-amber/60`}
                  >
                    Replace key
                  </button>
                  <button
                    onClick={(event) => onDelete(project, event.currentTarget)}
                    aria-label={`Delete ${project.name}`}
                    className={`${action} hover:border-coral`}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
