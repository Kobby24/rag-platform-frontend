import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ClipboardCopy,
  Code2,
  Copy,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Layers3,
  Loader2,
  LogOut,
  Menu,
  MessageSquareCode,
  MonitorSmartphone,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import * as api from './api';

type AuthMode = 'signup' | 'login';
type ViewMode = 'landing' | 'dashboard';
type ToastTone = 'success' | 'error' | 'info';
type ChatRole = 'user' | 'assistant';

type Toast = {
  id: number;
  tone: ToastTone;
  title: string;
  message: string;
};

type AuthErrors = Partial<Record<'email' | 'password', string>>;

type KeyItem = {
  id: number;
  projectName: string;
  apiKey: string;
  createdAt: string;
};

type ChatMessage = {
  id: number;
  role: ChatRole;
  content: string;
  pending?: boolean;
};

const BASE_URL = api.BASE_URL;
const USER_JWT_STORAGE_KEY = 'user_jwt';
const DEVELOPER_KEY_STORAGE_KEY = 'developer_api_key';
const ACTIVE_KEYS_STORAGE_KEY = 'developer_api_keys';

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
    content: 'Try: "How do I generate a new API key?"',
  },
];

function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function maskKey(value: string) {
  if (!value) return 'No developer key yet';
  if (value.length <= 10) return `${value.slice(0, 4)}...`;
  return `${value.slice(0, 10)}...${value.slice(-4)}`;
}

function getAuthMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Request failed. Please try again.';
}

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authValues, setAuthValues] = useState({ email: '', password: '' });
  const [authErrors, setAuthErrors] = useState<AuthErrors>({});
  const [authBanner, setAuthBanner] = useState('');
  const [userJwt, setUserJwt] = useState<string | null>(null);
  const [developerApiKey, setDeveloperApiKey] = useState<string | null>(null);
  const [keys, setKeys] = useState<KeyItem[]>([]);
  const [projectName, setProjectName] = useState('Acme AI Assistant');
  const [keyLoading, setKeyLoading] = useState(false);
  const [revealKeys, setRevealKeys] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [chatInput, setChatInput] = useState('How do I call the API with my key?');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(starterMessages);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const messageIdRef = useRef(3);
  const keyIdRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const storedJwt = localStorage.getItem(USER_JWT_STORAGE_KEY);
    const storedKey = localStorage.getItem(DEVELOPER_KEY_STORAGE_KEY);
    const storedKeys = safeJsonParse<KeyItem[]>(localStorage.getItem(ACTIVE_KEYS_STORAGE_KEY), []);

    if (storedJwt) setUserJwt(storedJwt);
    if (storedKey) setDeveloperApiKey(storedKey);
    if (storedKeys.length) {
      setKeys(storedKeys);
      keyIdRef.current = storedKeys.length + 1;
    }

    if (storedJwt) setViewMode('dashboard');
  }, []);

  useEffect(() => {
    if (userJwt) {
      localStorage.setItem(USER_JWT_STORAGE_KEY, userJwt);
    } else {
      localStorage.removeItem(USER_JWT_STORAGE_KEY);
    }
  }, [userJwt]);

  useEffect(() => {
    if (developerApiKey) {
      localStorage.setItem(DEVELOPER_KEY_STORAGE_KEY, developerApiKey);
    } else {
      localStorage.removeItem(DEVELOPER_KEY_STORAGE_KEY);
    }
  }, [developerApiKey]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_KEYS_STORAGE_KEY, JSON.stringify(keys));
  }, [keys]);

  useEffect(() => {
    if (!developerApiKey && keys.length > 0) {
      setDeveloperApiKey(keys[0].apiKey);
    }
  }, [developerApiKey, keys]);

  const activeKeyItem = useMemo(
    () => keys.find((item) => item.apiKey === developerApiKey) || null,
    [developerApiKey, keys],
  );

  const addToast = (tone: ToastTone, title: string, message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, tone, title, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4200);
  };

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
    setAuthErrors({});
    setAuthBanner('');
    setMobileMenuOpen(false);
  };

  const closeAuth = () => {
    setAuthOpen(false);
    setAuthErrors({});
    setAuthBanner('');
  };

  const signOut = () => {
    setUserJwt(null);
    setDeveloperApiKey(null);
    setKeys([]);
    setChatMessages(starterMessages);
    setChatInput('How do I call the API with my key?');
    setProjectName('Acme AI Assistant');
    setViewMode('landing');
    addToast('info', 'Signed out', 'Your dashboard session has been cleared.');
  };

  const validateAuth = () => {
    const errors: AuthErrors = {};
    if (!authValues.email || !/^\S+@\S+\.\S+$/.test(authValues.email)) {
      errors.email = 'Enter a valid work email address.';
    }
    if (!authValues.password || authValues.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    setAuthErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBanner('');
    if (!validateAuth()) {
      return;
    }

    setAuthLoading(true);
    try {
      const response = authMode === 'signup'
        ? await api.register(authValues.email, authValues.password)
        : await api.login(authValues.email, authValues.password);

      const accessToken = api.extractAccessToken(response);
      if (!accessToken) {
        throw new Error('No access_token returned by the backend.');
      }

      setUserJwt(accessToken);
      setViewMode('dashboard');
      setAuthOpen(false);
      addToast('success', authMode === 'signup' ? 'Registration complete' : 'Login successful', 'You are now in the Developer Dashboard.');
    } catch (error) {
      const message = getAuthMessage(error);
      setAuthBanner(message);
      setAuthErrors({ email: message });
      addToast('error', 'Authentication failed', message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGenerateKey = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userJwt) {
      addToast('error', 'Missing session', 'Login is required before generating an API key.');
      return;
    }

    if (!projectName.trim()) {
      addToast('error', 'Project name required', 'Enter a project name before generating a key.');
      return;
    }

    setKeyLoading(true);
    try {
      const response = await api.generateKey(userJwt, projectName.trim());
      const apiKey = api.extractApiKey(response);
      if (!apiKey) {
        throw new Error('No api_key returned by the backend.');
      }

      const nextKey: KeyItem = {
        id: keyIdRef.current++,
        projectName: projectName.trim(),
        apiKey,
        createdAt: new Date().toISOString(),
      };

      setKeys((current) => [nextKey, ...current.filter((item) => item.apiKey !== apiKey)]);
      setDeveloperApiKey(apiKey);
      addToast('success', 'API key generated', 'The new key is now active for uploads and the playground.');
    } catch (error) {
      const message = getAuthMessage(error);
      addToast('error', 'Key generation failed', message);
    } finally {
      setKeyLoading(false);
    }
  };

  const selectKey = (apiKey: string) => {
    setDeveloperApiKey(apiKey);
    addToast('info', 'Active key switched', 'The playground and upload panel now use the selected key.');
  };

  const copyKey = async (apiKey: string) => {
    try {
      await navigator.clipboard.writeText(apiKey);
      addToast('success', 'Copied', 'API key copied to clipboard.');
    } catch {
      addToast('error', 'Copy failed', 'Clipboard access was denied by the browser.');
    }
  };

  const uploadDocument = async (file: File | null) => {
    if (!file) return;
    if (!developerApiKey) {
      setUploadError('Generate or select a developer API key before uploading.');
      addToast('error', 'Missing developer key', 'Uploads require an active developer API key.');
      return;
    }

    if (!/\.(pdf|txt|json|md)$/i.test(file.name)) {
      setUploadError('Only PDF, TXT, JSON, and MD files are accepted.');
      addToast('error', 'Invalid file type', 'Use PDF, TXT, JSON, or MD documents.');
      return;
    }

    setUploadLoading(true);
    setUploadError('');
    setUploadMessage('Uploading and chunking document...');

    try {
      const response = await api.uploadFile(developerApiKey, file);
      const message =
        (response && typeof response === 'object' && 'message' in response && String((response as Record<string, unknown>).message)) ||
        'Document ingested successfully.';
      setUploadMessage(message);
      addToast('success', 'Upload complete', message);
    } catch (error) {
      const message = getAuthMessage(error);
      setUploadError(message);
      setUploadMessage('');
      addToast('error', 'Upload failed', message);
    } finally {
      setUploadLoading(false);
      setDragActive(false);
    }
  };

  const handleChatSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = chatInput.trim();

    if (!trimmed || chatLoading) return;

    if (!developerApiKey) {
      addToast('error', 'Missing developer key', 'Generate an API key before using the playground.');
      return;
    }

    const userMessage: ChatMessage = { id: messageIdRef.current++, role: 'user', content: trimmed };
    setChatMessages((current) => [...current, userMessage]);
    setChatInput('');
    setChatLoading(true);

    const pendingId = messageIdRef.current++;
    setChatMessages((current) => [...current, { id: pendingId, role: 'assistant', content: 'Thinking...', pending: true }]);

    try {
      const response = await api.chat(developerApiKey, trimmed);
      const reply =
        (response && typeof response === 'object' && 'reply' in response && String((response as Record<string, unknown>).reply)) ||
        (response && typeof response === 'object' && 'answer' in response && String((response as Record<string, unknown>).answer)) ||
        JSON.stringify(response);

      setChatMessages((current) => current.map((message) => (message.id === pendingId ? { id: pendingId, role: 'assistant', content: reply } : message)));
      addToast('success', 'Reply received', 'The live backend answered your query.');
    } catch (error) {
      const message = getAuthMessage(error);
      setChatMessages((current) => current.map((item) => (item.id === pendingId ? { id: pendingId, role: 'assistant', content: `Request failed: ${message}` } : item)));
      addToast('error', 'Chat failed', message);
    } finally {
      setChatLoading(false);
    }
  };

  const curlPreview = useMemo(() => {
    const activeKey = developerApiKey || 'sk_live_your_key_here';
    const currentMessage = chatInput.trim() || 'Ask a question about your documents';
    return `curl -X POST "${BASE_URL}/api/v1/chat" \\
  -H "Authorization: Bearer ${activeKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"message":"${currentMessage.replace(/"/g, '\\"')}"}'`;
  }, [chatInput, developerApiKey]);

  const requestPayloadPreview = useMemo(
    () => JSON.stringify({ message: chatInput.trim() || 'Ask a question about your documents' }, null, 2),
    [chatInput],
  );

  const currentKeyDisplay = revealKeys && developerApiKey ? developerApiKey : maskKey(developerApiKey || '');

  return (
    <div className="relative min-h-screen overflow-hidden bg-pure-dark text-white">
      <div className="pointer-events-none absolute inset-0 mask-grid opacity-20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-radial-soft opacity-90" />

      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button
            className="flex items-center gap-3 transition-all duration-300 ease-in-out hover:opacity-90"
            onClick={() => (viewMode === 'landing' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : setViewMode('dashboard'))}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal/20 text-teal shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">RAG-as-a-Service</div>
              <div className="text-xs text-slate-500">Developer platform</div>
            </div>
          </button>

          {viewMode === 'landing' ? (
            <nav className="hidden items-center gap-8 md:flex">
              {navItems.map((item) => (
                <a key={item.label} href={item.href} className="text-sm text-slate-300 transition-all duration-300 ease-in-out hover:text-white">
                  {item.label}
                </a>
              ))}
            </nav>
          ) : (
            <div className="hidden items-center gap-3 md:flex">
              <button
                onClick={signOut}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white transition-all duration-300 ease-in-out hover:border-coral hover:bg-white/5"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}

          {viewMode === 'landing' ? (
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
          ) : null}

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
              {viewMode === 'landing' ? (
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
              ) : (
                <div className="flex flex-col gap-3">
                  <button
                    onClick={signOut}
                    className="rounded-2xl border border-white/10 px-4 py-3 text-left text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-coral hover:bg-white/5"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <AnimatePresence mode="wait">
        {viewMode === 'landing' ? (
          <motion.main
            key="landing"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-14"
          >
            <section className="grid items-center gap-12 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:py-14">
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} className="relative">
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

              <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12, ease: 'easeOut' }} className="relative">
                <div className="absolute -left-4 -top-4 h-24 w-24 rounded-full bg-teal/20 blur-3xl" />
                <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-amber/15 blur-3xl" />
                <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/80 p-5 shadow-[0_25px_120px_rgba(0,0,0,0.65)] backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Platform Snapshot</div>
                      <div className="mt-1 text-xl font-semibold text-white">Production-ready RAG API</div>
                    </div>
                    <div className="rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-xs text-teal">Live ingestion</div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <Code2 className="h-4 w-4 text-teal" /> REST endpoint
                      </div>
                      <pre className="mt-4 overflow-auto rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-sm leading-6 text-slate-200">
                        <code>{`POST /v1/chat
Authorization: Bearer sk_live_...

{ "message": "How do I reset access?" }`}</code>
                      </pre>
                    </div>
                    <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <Layers3 className="h-4 w-4 text-amber" /> Sources used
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
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, ease: 'easeOut' }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                    <Sparkles className="h-4 w-4 text-amber" /> How it works
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">From raw knowledge to a secure chat API in three steps.</h2>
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
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.6, ease: 'easeOut' }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber/20 bg-amber/10 px-4 py-2 text-sm text-amber">
                    <MonitorSmartphone className="h-4 w-4" /> Interactive playground
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">Test drive the RAG flow before you ship.</h2>
                  <p className="mt-4 text-lg leading-8 text-slate-400">
                    Uploading is mocked on the landing page, but the authenticated dashboard connects to the live backend.
                  </p>
                </div>

                <div className="mt-10 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
                  <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Ingestion panel</div>
                        <div className="mt-1 text-2xl font-semibold text-white">Drop knowledge files</div>
                      </div>
                      <div className="rounded-full bg-teal/20 px-3 py-1 text-xs text-teal">Demo</div>
                    </div>
                    <div className="mt-6 rounded-[1.75rem] border border-dashed border-teal/30 bg-black/50 p-8 transition-all duration-300 ease-in-out hover:border-teal/60 hover:bg-black/60">
                      <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal/15 text-teal shadow-glow">
                          <UploadCloud className="h-7 w-7" />
                        </div>
                        <p className="mt-4 text-lg font-semibold text-white">Secure document dropzone</p>
                        <p className="mt-2 text-sm leading-7 text-slate-400">PDF, TXT, JSON, docs, or markdown are processed into a source-aware vector index.</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex min-h-[32rem] flex-col rounded-[2rem] border border-white/10 bg-deep-slate/75 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                      <div>
                        <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Chat interface</div>
                        <div className="mt-1 text-2xl font-semibold text-white">Ask the assistant</div>
                      </div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Mocked</div>
                    </div>
                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                      {starterMessages.map((message) => (
                        <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-7 ${message.role === 'user' ? 'bg-teal text-white shadow-glow' : 'border border-white/10 bg-black/40 text-slate-200'}`}>
                            {message.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>

            <section id="security" className="py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6, ease: 'easeOut' }} className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-8 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="inline-flex items-center gap-2 rounded-full border border-coral/20 bg-coral/10 px-4 py-2 text-sm text-coral">
                    <ShieldCheck className="h-4 w-4" /> Security built in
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
                    <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">JSON response</div>
                  </div>
                  <pre className="mt-6 overflow-auto rounded-[1.75rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-7 text-slate-200">
{`{
  "reply": "Use Bearer auth with your project key.",
  "endpoint": "/api/v1/chat",
  "payload": {
    "message": "How do I reset access?"
  }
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
          </motion.main>
        ) : (
          <motion.main
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-10"
          >
            <section className="mb-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal shadow-glow">
                  <Database className="h-4 w-4" /> Authenticated Developer Dashboard
                </div>
                <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl">
                  Manage keys, ingest documents, and test your RAG API.
                </h1>
                <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                  Your `user_jwt` powers dashboard actions. The active `developer_api_key` powers uploads and the chat console.
                </p>
              </div>
              <div className="flex justify-start lg:justify-end">
                <button
                  onClick={signOut}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white transition-all duration-300 ease-in-out hover:border-coral hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-4">
              {[
                ['Session', userJwt ? 'Active' : 'Missing'],
                ['API Keys', String(keys.length)],
                ['Active Key', developerApiKey ? 'Ready' : 'None'],
                ['Uploads', uploadMessage || 'Idle'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[1.75rem] border border-white/10 bg-deep-slate/80 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="text-sm text-slate-400">{label}</div>
                  <div className="mt-2 text-2xl font-bold text-white">{value}</div>
                </div>
              ))}
            </section>

            <section className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-5">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-500">API Key Management</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Generate a project key</h2>
                    </div>
                    <button
                      onClick={() => setRevealKeys((current) => !current)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-300 transition-all duration-300 ease-in-out hover:border-teal/50 hover:text-white"
                    >
                      {revealKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {revealKeys ? 'Hide' : 'Reveal'}
                    </button>
                  </div>

                  <form onSubmit={handleGenerateKey} className="mt-5 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Project Name</label>
                      <input
                        value={projectName}
                        onChange={(event) => setProjectName(event.target.value)}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-all duration-300 ease-in-out placeholder:text-slate-500 focus:border-teal focus:shadow-glow"
                        placeholder="Acme AI Assistant"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={keyLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:bg-[#0b8d7c] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {keyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {keyLoading ? 'Generating...' : 'Generate API Key'}
                    </button>
                  </form>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Active Developer Key</div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <code className="font-mono text-sm text-white break-all">{currentKeyDisplay}</code>
                      <button
                        onClick={() => developerApiKey && copyKey(developerApiKey)}
                        disabled={!developerApiKey}
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ClipboardCopy className="h-4 w-4" />
                        Copy
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Knowledge Base Ingestion</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Upload and chunk documents</h2>
                    </div>
                    <div className={`rounded-full px-3 py-1 text-xs ${uploadLoading ? 'bg-amber/20 text-amber' : 'bg-teal/20 text-teal'}`}>
                      {uploadLoading ? 'Uploading...' : 'Ready'}
                    </div>
                  </div>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragActive(false);
                      void uploadDocument(event.dataTransfer.files?.[0] || null);
                    }}
                    className={`mt-5 cursor-pointer rounded-[1.75rem] border border-dashed p-8 text-center transition-all duration-300 ease-in-out ${
                      dragActive ? 'border-teal bg-teal/10' : 'border-teal/30 bg-black/40 hover:border-teal/60 hover:bg-black/55'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.txt,.json,.md"
                      className="hidden"
                      onChange={(event) => void uploadDocument(event.target.files?.[0] || null)}
                    />
                    <UploadCloud className="mx-auto h-10 w-10 text-teal" />
                    <p className="mt-4 text-lg font-semibold text-white">
                      {uploadLoading ? 'Uploading and chunking document...' : 'Drop a PDF or text file here'}
                    </p>
                    <p className="mt-2 text-sm text-slate-400">Supported formats: PDF, TXT, JSON, MD</p>
                    <button
                      type="button"
                      disabled={uploadLoading}
                      onClick={(event) => {
                        event.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Choose file
                    </button>
                  </div>

                  <AnimatePresence>
                    {(uploadError || uploadMessage) ? (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${uploadError ? 'border-coral/30 bg-coral/10 text-coral' : 'border-teal/30 bg-teal/10 text-teal'}`}
                      >
                        <div className="flex items-start gap-2">
                          {uploadError ? <AlertCircle className="mt-0.5 h-4 w-4" /> : <CheckCircle2 className="mt-0.5 h-4 w-4" />}
                          <span>{uploadError || uploadMessage}</span>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Active Keys</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Key table</h2>
                    </div>
                    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">{keys.length} saved</div>
                  </div>

                  <div className="mt-5 overflow-hidden rounded-2xl border border-white/10">
                    <table className="min-w-full divide-y divide-white/10 text-left text-sm">
                      <thead className="bg-black/40 text-slate-400">
                        <tr>
                          <th className="px-4 py-3 font-medium">Project</th>
                          <th className="px-4 py-3 font-medium">API Key</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 bg-black/20">
                        {keys.length === 0 ? (
                          <tr>
                            <td className="px-4 py-4 text-slate-400" colSpan={3}>
                              No active keys yet.
                            </td>
                          </tr>
                        ) : (
                          keys.map((item) => (
                            <tr key={item.id} className={item.apiKey === developerApiKey ? 'bg-teal/5' : ''}>
                              <td className="px-4 py-4 text-white">{item.projectName}</td>
                              <td className="px-4 py-4 font-mono text-slate-300">{revealKeys ? item.apiKey : maskKey(item.apiKey)}</td>
                              <td className="px-4 py-4">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    onClick={() => selectKey(item.apiKey)}
                                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 transition-all duration-300 ease-in-out hover:border-teal/50"
                                  >
                                    Use active
                                  </button>
                                  <button
                                    onClick={() => copyKey(item.apiKey)}
                                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 transition-all duration-300 ease-in-out hover:border-amber/60"
                                  >
                                    Copy
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Live API Playground</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">RAG chat console</h2>
                    </div>
                    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                      <MessageSquareCode className="h-4 w-4 text-teal" />
                      {chatLoading ? 'Typing...' : 'Ready'}
                    </div>
                  </div>

                  <div className="mt-5 flex min-h-[26rem] flex-col rounded-[1.75rem] border border-white/10 bg-black/35">
                    <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                      {chatMessages.map((message) => (
                        <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[90%] rounded-3xl px-4 py-3 text-sm leading-7 ${
                              message.role === 'user'
                                ? 'bg-teal text-white shadow-glow'
                                : 'border border-white/10 bg-black/50 text-slate-200'
                            }`}
                          >
                            {message.content}
                            {message.pending ? <span className="ml-2 inline-block animate-pulse text-amber">...</span> : null}
                          </div>
                        </div>
                      ))}
                      {chatLoading ? (
                        <div className="flex justify-start">
                          <div className="rounded-3xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-slate-400">
                            Thinking from your uploaded knowledge base...
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <form onSubmit={handleChatSubmit} className="border-t border-white/10 p-4">
                      <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-black/55 px-4 py-3 transition-all duration-300 ease-in-out focus-within:border-teal/60 focus-within:shadow-glow">
                        <input
                          value={chatInput}
                          onChange={(event) => setChatInput(event.target.value)}
                          placeholder="Ask about API auth, citations, or retrieval..."
                          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                        />
                        <button
                          type="submit"
                          disabled={chatLoading || !developerApiKey}
                          className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white transition-all duration-300 ease-in-out hover:scale-[1.03] hover:bg-[#0b8d7c] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Send className="h-4 w-4" />
                          Send
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
                  <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Dynamic curl</div>
                        <h3 className="mt-1 text-xl font-semibold text-white">Request preview</h3>
                      </div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Live</div>
                    </div>
                    <pre className="mt-5 overflow-auto rounded-[1.5rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-7 text-slate-200">
{curlPreview}
                    </pre>
                    <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-4">
                      <div className="mb-2 text-xs uppercase tracking-[0.25em] text-slate-500">JSON payload</div>
                      <pre className="overflow-auto font-mono text-sm leading-7 text-slate-200">{requestPayloadPreview}</pre>
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-teal/15 to-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal/20 text-teal">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="text-xs uppercase tracking-[0.25em] text-slate-500">Session state</div>
                        <div className="mt-1 text-xl font-semibold text-white">Authenticated and active</div>
                      </div>
                    </div>
                    <div className="mt-5 space-y-3 text-sm text-slate-300">
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>user_jwt</span>
                        <span className="font-mono text-white">{userJwt ? 'saved' : 'missing'}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>developer_api_key</span>
                        <span className="font-mono text-white">{developerApiKey ? 'active' : 'missing'}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>Selected key</span>
                        <span className="font-mono text-white">{activeKeyItem ? activeKeyItem.projectName : 'none'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </motion.main>
        )}
      </AnimatePresence>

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
                    <Sparkles className="h-4 w-4 text-amber" /> Secure developer onboarding
                  </div>
                  <h3 className="mt-6 text-4xl font-black tracking-tight text-white">Launch a clean RAG product stack in one flow.</h3>
                  <p className="mt-4 text-base leading-8 text-slate-400">
                    Create a workspace, authenticate with your user JWT, and then generate developer API keys from the dashboard.
                  </p>
                  <div className="mt-8 space-y-3 text-sm text-slate-300">
                    {['JWT for dashboard actions', 'Developer API keys for uploads and chat', 'A calm dark interface built for developers'].map((item) => (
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
                      <h3 className="mt-2 text-3xl font-bold text-white">{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h3>
                    </div>
                    <button onClick={closeAuth} className="rounded-full border border-white/10 p-2 text-slate-300 transition-all duration-300 ease-in-out hover:border-teal/50 hover:text-white" aria-label="Close authentication modal">
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-2 rounded-2xl border border-white/10 bg-black/30 p-1">
                    {(['signup', 'login'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          setAuthMode(mode);
                          setAuthErrors({});
                          setAuthBanner('');
                        }}
                        className={`rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 ease-in-out ${authMode === mode ? 'bg-teal text-white shadow-glow' : 'text-slate-400 hover:text-white'}`}
                      >
                        {mode === 'signup' ? 'Sign Up' : 'Log In'}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Email</label>
                      <input
                        value={authValues.email}
                        onChange={(event) => setAuthValues((current) => ({ ...current, email: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-all duration-300 ease-in-out placeholder:text-slate-500 focus:border-teal focus:shadow-glow"
                        placeholder="dev@company.com"
                        type="email"
                      />
                      {authErrors.email ? <p className="mt-2 text-sm text-coral">{authErrors.email}</p> : null}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Password</label>
                      <input
                        value={authValues.password}
                        onChange={(event) => setAuthValues((current) => ({ ...current, password: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-all duration-300 ease-in-out placeholder:text-slate-500 focus:border-teal focus:shadow-glow"
                        placeholder="Minimum 8 characters"
                        type="password"
                      />
                      {authErrors.password ? <p className="mt-2 text-sm text-coral">{authErrors.password}</p> : null}
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow transition-all duration-300 ease-in-out hover:bg-[#0b8d7c] hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_42px_rgba(10,124,110,0.3)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {authLoading ? 'Please wait...' : authMode === 'signup' ? 'Create Account' : 'Log In'}
                    </button>
                  </form>

                  <AnimatePresence mode="wait">
                    {authBanner ? (
                      <motion.div
                        key={authBanner}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 12 }}
                        className="mt-4 rounded-2xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm leading-7 text-coral"
                      >
                        {authBanner}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[min(92vw,24rem)] flex-col gap-3">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, y: -10 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: 24, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
                toast.tone === 'success'
                  ? 'border-teal/30 bg-teal/10 text-teal'
                  : toast.tone === 'error'
                    ? 'border-coral/30 bg-coral/10 text-coral'
                    : 'border-white/10 bg-deep-slate/90 text-slate-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {toast.tone === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4" />
                ) : toast.tone === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4" />
                ) : (
                  <ClipboardCopy className="mt-0.5 h-4 w-4" />
                )}
                <div>
                  <div className="font-semibold">{toast.title}</div>
                  <div className="text-sm leading-6 opacity-90">{toast.message}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
