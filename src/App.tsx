import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronRight,
  Code2,
  KeyRound,
  Layers3,
  MessageSquareCode,
  MonitorSmartphone,
  Menu,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import * as api from './api';

type AuthMode = 'signup' | 'login';

type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
};

type AuthErrors = Partial<Record<'email' | 'password' | 'projectName', string>>;

const navItems = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Test Drive', href: '#test-drive' },
  { label: 'Security', href: '#security' },
];

const steps = [
  {
    icon: UploadCloud,
    title: 'Upload Knowledge',
    description: 'Drop PDFs, TXT files, JSON docs, or product notes into a secure ingestion pipeline.',
  },
  {
    icon: KeyRound,
    title: 'Generate Secure API Key',
    description: 'Issue scoped keys instantly so every project gets isolated access and usage control.',
  },
  {
    icon: MessageSquareCode,
    title: 'Integrate & Chat',
    description: 'Call a REST endpoint from any stack and ship AI answers powered by your own data.',
  },
];

const starterMessages: ChatMessage[] = [
  {
    id: 1,
    role: 'assistant',
    content: 'Ask about your docs, and I will answer from the uploaded knowledge base.',
  },
  {
    id: 2,
    role: 'assistant',
    content: 'Try: "What does the API return if the source document is missing?"',
  },
];

const assistantReplies = [
  'Based on the indexed docs, the API returns a structured JSON payload with the answer, source citations, and confidence score.',
  'Your docs show a secure REST flow: ingest files, retrieve embeddings, and query the endpoint with scoped API keys.',
  'The current project configuration supports low-latency retrieval with source-aware responses and traceable citations.',
  'I found a direct answer in the uploaded knowledge base and can also surface the supporting paragraph IDs on demand.',
];

function App() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages);
  const [chatInput, setChatInput] = useState('How do I call the API with my key?');
  const [chatLoading, setChatLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<'idle' | 'processing' | 'ready'>('ready');
  const [formValues, setFormValues] = useState({ email: '', password: '', projectName: 'Acme AI Assistant' });
  const [formErrors, setFormErrors] = useState<AuthErrors>({});
  const [formSuccess, setFormSuccess] = useState('');
  const messageIdRef = useRef(3);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('rags_token');
    const storedKey = localStorage.getItem('rags_api_key');
    if (stored) setToken(stored);
    if (storedKey) setApiKey(storedKey);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const totalMessages = useMemo(() => messages.length, [messages]);

  const handleChatSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextMessage = chatInput.trim();

    if (!nextMessage || chatLoading) {
      return;
    }

    const userMessage: ChatMessage = {
      id: messageIdRef.current++,
      role: 'user',
      content: nextMessage,
    };

    setMessages((current) => [...current, userMessage]);
    setChatInput('');
    setChatLoading(true);
    setUploadState('processing');

    // If apiKey exists, call backend chat; otherwise simulate
    if (apiKey) {
      api
        .chatWithApiKey(apiKey, nextMessage)
        .then((res: any) => {
          const content = res?.answer || JSON.stringify(res);
          setMessages((current) => [
            ...current,
            { id: messageIdRef.current++, role: 'assistant', content },
          ]);
        })
        .catch(() => {
          const reply = assistantReplies[(messageIdRef.current + nextMessage.length) % assistantReplies.length];
          setMessages((current) => [
            ...current,
            { id: messageIdRef.current++, role: 'assistant', content: reply },
          ]);
        })
        .finally(() => {
          setChatLoading(false);
          setUploadState('ready');
        });
      return;
    }

    timerRef.current = window.setTimeout(() => {
      const reply = assistantReplies[(messageIdRef.current + nextMessage.length) % assistantReplies.length];
      setMessages((current) => [
        ...current,
        {
          id: messageIdRef.current++,
          role: 'assistant',
          content: reply,
        },
      ]);
      setChatLoading(false);
      setUploadState('ready');
    }, 1100);
  };

  const validateForm = () => {
    const errors: AuthErrors = {};

    if (!formValues.email || !/^\S+@\S+\.\S+$/.test(formValues.email)) {
      errors.email = 'Enter a valid work email address.';
    }

    if (!formValues.password || formValues.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    // Registration requires only email and password now

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAuthSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormSuccess('');

    if (!validateForm()) {
      return;
    }
    // call backend (register accepts only email and password)
    (authMode === 'signup' ? api.register : api.login)(formValues.email, formValues.password)
      .then((res: any) => {
        // login returns token, register may return similar
        const tok = res?.token || res?.accessToken || (res?.data && res.data.token) || null;
        if (tok) {
          setToken(tok);
          localStorage.setItem('rags_token', tok);
        }

        setFormSuccess(authMode === 'signup' ? `Workspace created. Check your inbox for the API key.` : 'Logged in successfully.');

        // auto-generate API key after signup/login
        if (tok) {
          api
            .generateKey(tok)
            .then((r: any) => {
              const key = r?.apiKey || r?.key || r?.data?.apiKey || null;
              if (key) {
                setApiKey(key);
                localStorage.setItem('rags_api_key', key);
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        setFormErrors({ email: 'Authentication failed. Check credentials.' });
      });
  };

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
    setFormErrors({});
    setFormSuccess('');
    setMobileMenuOpen(false);
  };

  const closeAuth = () => {
    setAuthOpen(false);
    setFormErrors({});
    setFormSuccess('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-pure-dark text-white">
      <div className="pointer-events-none absolute inset-0 mask-grid opacity-20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-radial-soft opacity-90" />

      <header className="sticky top-0 z-40 border-b border-white/10 backdrop-blur-md bg-black/50">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button className="flex items-center gap-3 transition-all duration-300 ease-in-out hover:opacity-90" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal/20 text-teal shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">RAG-as-a-Service</div>
              <div className="text-xs text-slate-500">Developer platform</div>
            </div>
          </button>

          <nav className="hidden items-center gap-8 md:flex">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-sm text-slate-300 transition-all duration-300 ease-in-out hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              onClick={() => openAuth('login')}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-white transition-all duration-300 ease-in-out hover:border-teal/60 hover:bg-white/5"
            >
              Log In
            </button>
            <button
              onClick={() => openAuth('signup')}
              className="rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:scale-[1.02] hover:bg-[#0b8d7c]"
            >
              Start Building
            </button>
          </div>

          <button
            className="rounded-full border border-white/10 p-2 text-white transition-all duration-300 ease-in-out hover:border-teal/60 hover:bg-white/5 md:hidden"
            onClick={() => setMobileMenuOpen((current) => !current)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="border-t border-white/10 bg-black/90 px-4 py-4 md:hidden"
            >
              <div className="flex flex-col gap-3">
                {navItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-2xl border border-white/10 bg-deep-slate/80 px-4 py-3 text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50"
                  >
                    {item.label}
                  </a>
                ))}
                <button
                  onClick={() => openAuth('login')}
                  className="rounded-2xl border border-white/10 px-4 py-3 text-left text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50"
                >
                  Log In
                </button>
                <button
                  onClick={() => openAuth('signup')}
                  className="rounded-2xl bg-teal px-4 py-3 text-left text-sm font-semibold text-white transition-all duration-300 ease-in-out hover:bg-[#0b8d7c]"
                >
                  Start Building
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-14">
        <section className="grid items-center gap-12 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:py-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal shadow-glow">
              <ShieldCheck className="h-4 w-4" />
              Secure retrieval. Instant developer UX.
            </div>
            <h1 className="max-w-4xl text-balance text-5xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
              Build AI Assistants with Your Data in Minutes.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400 sm:text-xl">
              Upload docs, generate a secure API key, and instantly get a REST endpoint that answers from your knowledge base with citations.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <button
                onClick={() => openAuth('signup')}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-teal px-6 py-3.5 text-base font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:scale-[1.03] hover:bg-[#0b8d7c] hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_50px_rgba(10,124,110,0.35)]"
              >
                Start Building
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              <a
                href="#test-drive"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition-all duration-300 ease-in-out hover:border-amber/60 hover:bg-white/10 hover:shadow-glow-amber"
              >
                Try the Demo
                <ChevronRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                ['99.9%', 'Uptime-ready API'],
                ['< 2 min', 'From upload to endpoint'],
                ['SOC 2', 'Security-minded design'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-3xl border border-white/10 bg-deep-slate/75 p-4 shadow-2xl shadow-black/40 backdrop-blur-sm">
                  <div className="text-2xl font-black text-white">{value}</div>
                  <div className="mt-1 text-sm text-slate-400">{label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: 'easeOut' }}
            className="relative"
          >
            <div className="absolute -left-4 -top-4 h-24 w-24 rounded-full bg-teal/20 blur-3xl" />
            <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-amber/15 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/80 p-5 shadow-[0_25px_120px_rgba(0,0,0,0.65)] backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Platform Snapshot</div>
                  <div className="mt-1 text-xl font-semibold text-white">Production-ready RAG API</div>
                </div>
                <div className="rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-xs text-teal">
                  Live ingestion
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                  <div className="flex items-center gap-3 text-sm text-slate-300">
                    <Code2 className="h-4 w-4 text-teal" />
                    REST endpoint
                  </div>
                  <pre className="mt-4 overflow-auto rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-sm leading-6 text-slate-200">
                    <code>{`POST /v1/chat
Authorization: Bearer sk_live_...

{ "query": "How do I reset access?" }`}</code>
                  </pre>
                </div>
                <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                  <div className="flex items-center gap-3 text-sm text-slate-300">
                    <Layers3 className="h-4 w-4 text-amber" />
                    Sources used
                  </div>
                  <div className="mt-4 space-y-3">
                    {['Onboarding.pdf', 'API-guide.json', 'Security.txt'].map((source, index) => (
                      <div key={source} className="flex items-center justify-between rounded-2xl border border-white/10 bg-deep-slate-2/70 px-4 py-3 text-sm text-slate-300">
                        <span>{source}</span>
                        <span className="text-xs text-slate-500">#{index + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-teal/15 bg-gradient-to-r from-teal/10 to-amber/10 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-300">Query latency</div>
                  <div className="font-mono text-sm text-white">142 ms</div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-teal to-amber" />
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="how-it-works" className="py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                <Sparkles className="h-4 w-4 text-amber" />
                How it works
              </div>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                From raw knowledge to a secure chat API in three steps.
              </h2>
              <p className="mt-4 text-lg leading-8 text-slate-400">
                The workflow is simple enough for an afternoon build, but structured enough for production teams.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.article
                    key={step.title}
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="group rounded-[1.75rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm transition-all duration-300 ease-in-out hover:border-teal/50 hover:shadow-glow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal/20 bg-teal/10 text-teal transition-all duration-300 ease-in-out group-hover:bg-teal/20">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="text-sm font-mono text-slate-500">0{index + 1}</div>
                    </div>
                    <h3 className="mt-6 text-xl font-semibold text-white">{step.title}</h3>
                    <p className="mt-3 leading-7 text-slate-400">{step.description}</p>
                    <div className="mt-6 h-px w-full bg-gradient-to-r from-teal/70 via-white/10 to-transparent" />
                  </motion.article>
                );
              })}
            </div>
          </motion.div>
        </section>

        <section id="test-drive" className="py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber/20 bg-amber/10 px-4 py-2 text-sm text-amber">
                <MonitorSmartphone className="h-4 w-4" />
                Interactive playground
              </div>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Test drive the RAG flow before you ship.
              </h2>
              <p className="mt-4 text-lg leading-8 text-slate-400">
                Uploading is mocked, but the chat loop behaves like a real assistant so developers can visualize the product instantly.
              </p>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Ingestion panel</div>
                    <div className="mt-1 text-2xl font-semibold text-white">Drop knowledge files</div>
                  </div>
                  <div
                    className={`rounded-full px-3 py-1 text-xs transition-all duration-300 ease-in-out ${
                      uploadState === 'processing' ? 'bg-amber/20 text-amber' : 'bg-teal/20 text-teal'
                    }`}
                  >
                    {uploadState === 'processing' ? 'Indexing...' : 'Ready'}
                  </div>
                </div>

                <div className="mt-6 rounded-[1.75rem] border border-dashed border-teal/30 bg-black/50 p-8 transition-all duration-300 ease-in-out hover:border-teal/60 hover:bg-black/60">
                  <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal/15 text-teal shadow-glow">
                      <UploadCloud className="h-7 w-7" />
                    </div>
                    <p className="mt-4 text-lg font-semibold text-white">Secure document dropzone</p>
                    <p className="mt-2 text-sm leading-7 text-slate-400">
                      PDF, TXT, JSON, docs, or markdown are processed into a source-aware vector index.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-slate-300">
                      {['PDF', 'TXT', 'JSON', 'MD'].map((tag) => (
                        <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="mt-6 flex items-center gap-3">
                      <input
                        id="file-input"
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.currentTarget.files?.[0];
                          if (!f) return;
                          if (!token) {
                            setFormErrors({ email: 'Please log in to upload files.' });
                            return;
                          }
                          api.uploadFile(token, f).then(() => {
                            setUploadState('processing');
                            setTimeout(() => setUploadState('ready'), 900);
                          }).catch(() => setFormErrors({ email: 'Upload failed' }));
                        }}
                      />
                      <label htmlFor="file-input" className="cursor-pointer rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50">
                        Upload sample
                      </label>
                      <button
                        onClick={() => {
                          // create a small text blob and upload as a demo
                          if (!token) {
                            setFormErrors({ email: 'Please log in to upload files.' });
                            return;
                          }
                          const blob = new Blob([`Example doc uploaded at ${new Date().toISOString()}`], { type: 'text/plain' });
                          const file = new File([blob], 'example.txt', { type: 'text/plain' });
                          api.uploadFile(token, file).then(() => {
                            setUploadState('processing');
                            setTimeout(() => setUploadState('ready'), 900);
                          }).catch(() => setFormErrors({ email: 'Upload failed' }));
                        }}
                        className="rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:bg-[#0b8d7c]"
                      >
                        Mock upload
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Chunking</span>
                    <span className="font-mono text-white">96%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[96%] rounded-full bg-gradient-to-r from-teal to-amber" />
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Source citations</span>
                    <span className="font-mono text-white">12 docs</span>
                  </div>
                </div>
              </div>

              <div className="flex min-h-[32rem] flex-col rounded-[2rem] border border-white/10 bg-deep-slate/75 shadow-xl shadow-black/30 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                  <div>
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Chat interface</div>
                    <div className="mt-1 text-2xl font-semibold text-white">Ask the assistant</div>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                    {totalMessages} messages
                  </div>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-7 ${
                          message.role === 'user'
                            ? 'bg-teal text-white shadow-glow'
                            : 'border border-white/10 bg-black/40 text-slate-200'
                        }`}
                      >
                        {message.content}
                        {message.pending ? <span className="ml-2 inline-block animate-pulse text-amber">...</span> : null}
                      </div>
                    </div>
                  ))}
                  {chatLoading ? (
                    <div className="flex justify-start">
                      <div className="rounded-3xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-slate-400">
                        Thinking from your uploaded knowledge base...
                      </div>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={handleChatSubmit} className="border-t border-white/10 p-4">
                  <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-black/50 px-4 py-3 transition-all duration-300 ease-in-out focus-within:border-teal/60 focus-within:shadow-glow">
                    <input
                      value={chatInput}
                      onChange={(event) => setChatInput(event.target.value)}
                      placeholder="Ask about API auth, citations, or retrieval..."
                      className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white transition-all duration-300 ease-in-out hover:scale-[1.03] hover:bg-[#0b8d7c] disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={chatLoading}
                    >
                      <Send className="h-4 w-4" />
                      Send
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="security" className="py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="grid gap-5 lg:grid-cols-[1fr_0.9fr]"
          >
            <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-8 shadow-xl shadow-black/30 backdrop-blur-sm">
              <div className="inline-flex items-center gap-2 rounded-full border border-coral/20 bg-coral/10 px-4 py-2 text-sm text-coral">
                <ShieldCheck className="h-4 w-4" />
                Security built in
              </div>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-white">Auth and controls that feel polished, not bolted on.</h2>
              <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                Every interaction is tuned for a modern developer workflow: crisp validation, a calm dark UI, and a modal flow that never breaks the page context.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {[
                  ['Scoped API keys', 'Per-project access, revocation, and usage boundaries.'],
                  ['Citations first', 'Responses reference the exact source chunks used to answer.'],
                  ['Responsive UI', 'Landing page, modal, and playground all adapt cleanly to mobile.'],
                  ['Smooth transitions', 'Every panel, button, and modal uses consistent motion.'],
                ].map(([title, copy]) => (
                  <div key={title} className="rounded-3xl border border-white/10 bg-black/40 p-5">
                    <div className="text-base font-semibold text-white">{title}</div>
                    <div className="mt-2 text-sm leading-7 text-slate-400">{copy}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-teal/15 to-deep-slate/80 p-8 shadow-xl shadow-black/30 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Developer snippet</div>
                  <div className="mt-1 text-2xl font-semibold text-white">Ship with one endpoint</div>
                </div>
                <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">
                  JSON response
                </div>
              </div>
              <pre className="mt-6 overflow-auto rounded-[1.75rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-7 text-slate-200">
{`{
  "answer": "Use Bearer auth with your project key.",
  "sources": ["Onboarding.pdf", "API-guide.json"],
  "confidence": 0.94,
  "endpoint": "/v1/chat"
}`}
              </pre>
              <div className="mt-6 flex flex-wrap gap-3">
                {['Fast retrieval', 'Secure keys', 'Cited answers'].map((label) => (
                  <span key={label} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-slate-300">
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <AnimatePresence>
        {authOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-md"
            onClick={closeAuth}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.32, ease: 'easeInOut' }}
              className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/95 shadow-[0_30px_120px_rgba(0,0,0,0.8)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
                <div className="hidden bg-gradient-to-br from-teal/20 via-black to-amber/10 p-8 lg:block">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">
                    <Sparkles className="h-4 w-4 text-amber" />
                    Secure developer onboarding
                  </div>
                  <h3 className="mt-6 text-4xl font-black tracking-tight text-white">Launch a clean RAG product stack in one flow.</h3>
                  <p className="mt-4 text-base leading-8 text-slate-400">
                    Create a project, generate scoped credentials, and start querying your knowledge base without leaving the platform.
                  </p>
                  <div className="mt-8 space-y-3 text-sm text-slate-300">
                    {['Email verification ready', 'API key lifecycle controls', 'Modular project workspaces'].map((item) => (
                      <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                        <ChevronRight className="h-4 w-4 text-teal" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Authentication</div>
                      <h3 className="mt-2 text-3xl font-bold text-white">{authMode === 'signup' ? 'Create your workspace' : 'Welcome back'}</h3>
                    </div>
                    <button
                      onClick={closeAuth}
                      className="rounded-full border border-white/10 p-2 text-slate-300 transition-all duration-300 ease-in-out hover:border-teal/50 hover:text-white"
                      aria-label="Close authentication modal"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-2 rounded-2xl border border-white/10 bg-black/30 p-1">
                    {(['signup', 'login'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          setAuthMode(mode);
                          setFormErrors({});
                          setFormSuccess('');
                        }}
                        className={`rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 ease-in-out ${
                          authMode === mode ? 'bg-teal text-white shadow-glow' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {mode === 'signup' ? 'Sign Up' : 'Log In'}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Email</label>
                      <input
                        value={formValues.email}
                        onChange={(event) => setFormValues((current) => ({ ...current, email: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-all duration-300 ease-in-out placeholder:text-slate-500 focus:border-teal focus:shadow-glow"
                        placeholder="dev@company.com"
                        type="email"
                      />
                      {formErrors.email ? <p className="mt-2 text-sm text-coral">{formErrors.email}</p> : null}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Password</label>
                      <input
                        value={formValues.password}
                        onChange={(event) => setFormValues((current) => ({ ...current, password: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-all duration-300 ease-in-out placeholder:text-slate-500 focus:border-teal focus:shadow-glow"
                        placeholder="Minimum 8 characters"
                        type="password"
                      />
                      {formErrors.password ? <p className="mt-2 text-sm text-coral">{formErrors.password}</p> : null}
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:bg-[#0b8d7c] hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_42px_rgba(10,124,110,0.3)]"
                    >
                      {authMode === 'signup' ? 'Create Account' : 'Log In'}
                    </button>
                  </form>

                  <div className="mt-4 space-y-2">
                    <div className="text-sm text-slate-300">API Key</div>
                    <div className="flex items-center gap-3">
                      <input readOnly value={apiKey ?? ''} placeholder="No key yet" className="flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-2 font-mono text-sm text-slate-200" />
                      <button
                        onClick={() => {
                          if (!token) {
                            setFormErrors({ email: 'Log in first to generate keys.' });
                            return;
                          }
                          api.generateKey(token).then((r: any) => {
                            const key = r?.apiKey || r?.key || null;
                            if (key) {
                              setApiKey(key);
                              localStorage.setItem('rags_api_key', key);
                            }
                          });
                        }}
                        className="rounded-full bg-amber px-3 py-2 text-sm font-semibold text-black transition-all duration-300 ease-in-out hover:scale-[1.02]"
                      >
                        Generate
                      </button>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    {formSuccess ? (
                      <motion.div
                        key={formSuccess}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 12 }}
                        className="mt-4 rounded-2xl border border-teal/30 bg-teal/10 px-4 py-3 text-sm leading-7 text-teal"
                      >
                        {formSuccess}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default App;