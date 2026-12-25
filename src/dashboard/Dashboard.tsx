import { motion } from 'framer-motion';
import { Database } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api';
import { Confirmation, ConfirmDialog } from '../ConfirmDialog';
import { ACTIVE_PROJECT } from '../session';
import { errorMessage } from '../ui';
import { ChatCard } from './ChatCard';
import { CreateProjectCard } from './CreateProjectCard';
import { FilesCard } from './FilesCard';
import { NewKeyDialog } from './NewKeyDialog';
import { ProjectList, ProjectsStatus } from './ProjectList';
import { RequestPreview } from './RequestPreview';
import type { AddToast } from './types';
import { useRun } from './useRun';

// Keys that earlier versions of this site kept in the browser.
const OLD_KEY_STORAGE = ['developer_api_key', 'developer_api_keys'];

type NewKey = { project: api.NewProject; trigger: HTMLElement | null };

export function Dashboard({ onExpired, addToast }: { onExpired: () => void; addToast: AddToast }) {
  const [projects, setProjects] = useState<api.Project[]>([]);
  const [status, setStatus] = useState<ProjectsStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [chosenId, setChosenId] = useState(() => localStorage.getItem(ACTIVE_PROJECT));
  const [newKey, setNewKey] = useState<NewKey | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const run = useRun(() => {
    // Close these first, so that they do not get in the way of the login dialog.
    setConfirmOpen(false);
    setNewKey(null);
    onExpired();
  });

  const active = projects.find((item) => item.id === chosenId) ?? projects[0] ?? null;
  const cardKey = active?.id ?? 'none';

  const loadProjects = useCallback(async () => {
    setStatus('loading');
    try {
      setProjects(await run(api.listProjects));
      setStatus('ready');
    } catch (error) {
      setLoadError(errorMessage(error));
      setStatus('error');
    }
  }, [run]);

  useEffect(() => {
    OLD_KEY_STORAGE.forEach((name) => localStorage.removeItem(name));
    void loadProjects();
  }, [loadProjects]);

  const choose = (id: string) => {
    localStorage.setItem(ACTIVE_PROJECT, id);
    setChosenId(id);
  };

  const confirm = (next: Confirmation) => {
    setConfirmation(next);
    setConfirmOpen(true);
  };

  const confirmReplaceKey = (project: api.Project, trigger: HTMLElement) =>
    confirm({
      title: `Replace the key for ${project.name}?`,
      body: 'The current key stops working straight away, so any app using it will need the new one. Your documents are kept.',
      action: 'Replace Key',
      trigger,
      onConfirm: async () => {
        const apiKey = await run((token) => api.replaceKey(token, project.id));
        return () => setNewKey({ project: { ...project, apiKey }, trigger });
      },
    });

  const confirmDelete = (project: api.Project, trigger: HTMLElement) =>
    confirm({
      title: `Delete ${project.name}?`,
      body: 'This permanently deletes the project, its API key and all its uploaded documents. Apps using this key will stop working.',
      action: 'Delete Project',
      trigger,
      onConfirm: async () => {
        await run((token) => api.deleteProject(token, project.id));
        setProjects((current) => current.filter((item) => item.id !== project.id));
        addToast('success', 'Project deleted', `${project.name} and its documents were deleted.`);
      },
    });

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-10"
    >
      <section className="mb-8 max-w-4xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal-light shadow-glow">
          <Database className="h-4 w-4" /> Developer dashboard
        </div>
        <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl">Manage projects, add files, and test your RAG API.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
          Each project has its own files and API key. Files and chat below use the project marked “In use”.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <CreateProjectCard
            run={run}
            onCreated={(project, trigger) => {
              setProjects((current) => [{ id: project.id, name: project.name }, ...current]);
              setStatus('ready');
              choose(project.id);
              setNewKey({ project, trigger });
            }}
          />
          <ProjectList
            projects={projects}
            status={status}
            error={loadError}
            activeId={active?.id ?? null}
            onRetry={() => void loadProjects()}
            onUse={choose}
            onReplaceKey={confirmReplaceKey}
            onDelete={confirmDelete}
          />
        </div>
        {/* The keys give each project a fresh file list and chat. */}
        <div className="space-y-5">
          <FilesCard key={`files-${cardKey}`} project={active} run={run} onConfirm={confirm} />
          <ChatCard key={`chat-${cardKey}`} project={active} run={run} input={chatInput} onInput={setChatInput} />
          <RequestPreview message={chatInput} addToast={addToast} />
        </div>
      </section>

      <ConfirmDialog open={confirmOpen} confirmation={confirmation} onClose={() => setConfirmOpen(false)} />
      <NewKeyDialog project={newKey?.project ?? null} trigger={newKey?.trigger ?? null} onClose={() => setNewKey(null)} />
    </motion.main>
  );
}
