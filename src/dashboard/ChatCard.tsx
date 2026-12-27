import { MessageSquareCode, Send } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { card, errorMessage, eyebrow, pillButton } from '../ui';
import { Exchange, toHistory } from './chatHistory';
import type { Run } from './types';

type ChatCardProps = { project: api.Project | null; run: Run; input: string; onInput: (value: string) => void };

export function ChatCard({ project, run, input, onInput }: ChatCardProps) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(false);
  const logRef = useRef<HTMLDivElement | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [exchanges]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading || !project) return;

    const id = nextId.current++;
    const history = toHistory(exchanges);
    const finish = (result: Partial<Exchange>) =>
      setExchanges((current) => current.map((item) => (item.id === id ? { ...item, ...result } : item)));

    setExchanges((current) => [...current, { id, question }]);
    onInput('');
    setLoading(true);
    try {
      finish(await run((token) => api.chat(token, project.id, question, history)));
    } catch (error) {
      finish({ error: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className={eyebrow}>Live playground</div>
          <h2 className="mt-1 text-2xl font-semibold text-white">Chat with your files</h2>
          {project ? <p className="mt-1 break-words text-sm text-slate-400">Searching documents in {project.name}</p> : null}
        </div>
        {exchanges.length && !loading ? (
          <button onClick={() => setExchanges([])} className={`${pillButton} shrink-0`}>
            New chat
          </button>
        ) : (
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
            <MessageSquareCode className="h-4 w-4 text-teal-light" />
            {loading ? 'Typing...' : project ? 'Ready' : 'No project'}
          </div>
        )}
      </div>

      <div className="mt-5 flex h-[32rem] max-h-[80vh] flex-col rounded-[1.75rem] border border-white/10 bg-black/35">
        <div
          ref={logRef}
          role="log"
          aria-label="Chat messages"
          tabIndex={0}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5"
        >
          <Bubble>
            {project ? 'Ask about your files. I answer only from what you have uploaded to this project.' : 'Create a project and upload a file, then ask about it here.'}
          </Bubble>
          {exchanges.map(({ id, question, reply, sources, error }) => (
            <div key={id} className="space-y-4">
              <Bubble mine>{question}</Bubble>
              <Bubble failed={Boolean(error)}>
                {error ?? reply ?? 'Thinking…'}
                {sources?.length ? <Sources sources={sources} /> : null}
              </Bubble>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-black/55 px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 focus-within:border-teal/60 focus-within:shadow-glow">
            <input
              value={input}
              onChange={(event) => onInput(event.target.value)}
              maxLength={4000}
              aria-label="Message"
              placeholder="Ask about your documents..."
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={loading || !project}
              className="pressable inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </form>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-400">Answers are written by AI and can be wrong. Check anything important.</p>
    </div>
  );
}

function Bubble({ mine = false, failed = false, children }: { mine?: boolean; failed?: boolean; children: ReactNode }) {
  const look = mine
    ? 'bg-teal text-white shadow-glow'
    : failed
      ? 'border border-coral/30 bg-coral/10 text-coral'
      : 'border border-white/10 bg-black/50 text-slate-200';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[90%] whitespace-pre-wrap break-words rounded-3xl px-4 py-3 text-sm leading-7 ${look}`}>{children}</div>
    </div>
  );
}

function Sources({ sources }: { sources: api.ChatSource[] }) {
  return (
    <div className="mt-3 border-t border-white/10 pt-2 text-xs leading-5 text-slate-400">
      <div className="font-semibold text-slate-300">Sources searched</div>
      <ul>
        {sources.map((item) => (
          <li key={`${item.source}-${item.page}`}>
            {item.source}
            {item.page ? `, page ${item.page}` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
