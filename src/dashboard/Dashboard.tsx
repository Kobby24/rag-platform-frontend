import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { Confirmation, ConfirmDialog } from '../ConfirmDialog';
import { ACTIVE_PROJECT } from '../session';
import { errorMessage } from '../ui';
import { ChatCard } from './ChatCard';
import { Chat, emptyChat } from './chatHistory';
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
  // One chat per project, kept while the dashboard is open. A late reply joins its own project's chat.
  const [chats, setChats] = useState<Record<string, Chat>>({});
  const newButtonRef = useRef<HTMLButtonElement | null>(null);

  const run = useRun(() => {
    // Close these first, so that they do not get in the way of the login dialog.
    setConfirmOpen(false);
    setNewKey(null);
    onExpired();
  });

  const active = projects.find((item) => item.id === chosenId) ?? projects[0] ?? null;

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

  const updateChat = (id: string, update: (chat: Chat) => Chat) =>
    setChats((current) => ({ ...current, [id]: update(current[id] ?? emptyChat) }));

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
      tabIndex={-1}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="mx-auto max-w-7xl px-4 pb-24 pt-6 outline-none sm:px-6 lg:px-8"
    >
      <ProjectList
        projects={projects}
        status={status}
        error={loadError}
        active={active}
        run={run}
        newButtonRef={newButtonRef}
        onRetry={() => void loadProjects()}
        onUse={choose}
        onCreated={(project) => {
          setProjects((current) => [{ id: project.id, name: project.name }, ...current]);
          choose(project.id);
          setNewKey({ project, trigger: newButtonRef.current });
        }}
        onReplaceKey={confirmReplaceKey}
        onDelete={confirmDelete}
      />

      <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        {/* The key gives each project a fresh file list. */}
        <FilesCard key={active?.id ?? 'none'} project={active} run={run} onConfirm={confirm} />
        <ChatCard
          project={active}
          run={run}
          chat={(active && chats[active.id]) ?? emptyChat}
          onChat={(update) => active && updateChat(active.id, update)}
          input={chatInput}
          onInput={setChatInput}
        />
      </section>
      <div className="mt-5">
        <RequestPreview message={chatInput} addToast={addToast} />
      </div>

      <ConfirmDialog open={confirmOpen} confirmation={confirmation} onClose={() => setConfirmOpen(false)} />
      <NewKeyDialog project={newKey?.project ?? null} trigger={newKey?.trigger ?? null} onClose={() => setNewKey(null)} />
    </motion.main>
  );
}
