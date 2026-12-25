import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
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
import { FormEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import * as api from './api';
import { Dialog } from './Dialog';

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
  sources?: api.ChatSource[];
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
    description: 'Create a separate key for each project, ready to use straight away.',
  },
  {
    icon: MessageSquareCode,
    title: 'Integrate & Chat',
    description: 'Call a REST endpoint from any stack and ship AI answers powered by your own data.',
  },
];

const demoQuestions = [
  {
    question: 'How do I get an API key?',
    answer: 'Create an account, name your project in the dashboard, and choose Generate API Key.',
  },
  {
    question: 'Which files can I upload?',
    answer: 'PDF, TXT, JSON, and Markdown (.md) files.',
  },
  {
    question: 'How do I call the API?',
    answer: 'Send a POST request to /api/v1/chat with your key as a Bearer token and a JSON body containing "message".',
  },
];

// Critically damped: settles smoothly without overshoot and can be interrupted.
const spring = { type: 'spring', bounce: 0, duration: 0.35 } as const;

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
  const [authNotice, setAuthNotice] = useState('');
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
  const [demoIndex, setDemoIndex] = useState(0);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [dialogTrigger, setDialogTrigger] = useState<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const cancelSignOutRef = useRef<HTMLButtonElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    const log = chatLogRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [chatMessages]);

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

  // Buttons inside the mobile menu unmount when it closes, so use the menu button instead.
  const rememberTrigger = (event: MouseEvent<HTMLElement>) => {
    setDialogTrigger(mobileMenuOpen ? menuButtonRef.current : event.currentTarget);
  };

  const openAuth = (mode: AuthMode, event: MouseEvent<HTMLElement>) => {
    rememberTrigger(event);
setAuthMode(mode);
    setAuthOpen(true);
    setAuthErrors({});
    setAuthBanner('');
    setAuthNotice('');
    setMobileMenuOpen(false);
  };

  const closeAuth = () => {
    setAuthOpen(false);
    setAuthErrors({});
    setAuthBanner('');
    setAuthNotice('');
  };

  const requestSignOut = (event: MouseEvent<HTMLElement>) => {
    if (keys.length === 0) {
      signOut();
      return;
    }
    rememberTrigger(event);
    setMobileMenuOpen(false);
    setSignOutOpen(true);
  };

  const signOut = () => {
    setSignOutOpen(false);
    setMobileMenuOpen(false);
    setRevealKeys(false);
    setUploadMessage('');
    setUploadError('');
setUserJwt(null);
    setDeveloperApiKey(null);
    setKeys([]);
    setChatMessages(starterMessages);
    setChatInput('How do I call the API with my key?');
    setProjectName('Acme AI Assistant');
    setViewMode('landing');
    addToast('info', 'Signed out', 'Your session and saved keys were removed from this browser.');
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
    setAuthNotice('');
    if (!validateAuth()) {
      return;
    }

    setAuthLoading(true);
    try {
      const response = authMode === 'signup'
        ? await api.register(authValues.email, authValues.password)
        : await api.login(authValues.email, authValues.password);

      const accessToken = api.extractAccessToken(response);
      if (!accessToken && authMode === 'signup') {
        // The account exists but the email must be verified before logging in.
        setAuthMode('login');
        setAuthValues((current) => ({ ...current, password: '' }));
        setAuthNotice(api.extractMessage(response) || 'Account created. Check your email to verify it, then log in.');
        return;
      }
      if (!accessToken) {
        throw new Error('Login did not complete. Please try again.');
      }

      setUserJwt(accessToken);
      setViewMode('dashboard');
      setAuthOpen(false);
      addToast('success', authMode === 'signup' ? 'Registration complete' : 'Login successful', 'You are now in your dashboard.');
    } catch (error) {
      const message = getAuthMessage(error);
      setAuthBanner(message);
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
};

  const copyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast('success', 'Copied', message);
    } catch {
      addToast('error', 'Copy failed', 'Clipboard access was denied by the browser.');
    }
  };

  const uploadDocument = async (file: File | null) => {
    if (!file) return;
    if (!developerApiKey) {
      setUploadError('Generate or select an API key before uploading.');
return;
    }

    if (!/\.(pdf|txt|json|md)$/i.test(file.name)) {
      setUploadError('Only PDF, TXT, JSON, and MD files are accepted.');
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
} catch (error) {
      const message = getAuthMessage(error);
      setUploadError(message);
      setUploadMessage('');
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
    setChatMessages((current) => [...current, { id: pendingId, role: 'assistant', content: 'Thinking…', pending: true }]);

    try {
      const response = await api.chat(developerApiKey, trimmed);
      const reply =
        (response && typeof response === 'object' && 'reply' in response && String((response as Record<string, unknown>).reply)) ||
        (response && typeof response === 'object' && 'answer' in response && String((response as Record<string, unknown>).answer)) ||
        JSON.stringify(response);

      setChatMessages((current) => current.map((message) => (message.id === pendingId ? { id: pendingId, role: 'assistant', content: reply, sources: api.extractSources(response) } : message)));
} catch (error) {
      const message = getAuthMessage(error);
      setChatMessages((current) => current.map((item) => (item.id === pendingId ? { id: pendingId, role: 'assistant', content: `Request failed: ${message}` } : item)));
} finally {
      setChatLoading(false);
    }
  };

  const buildCurl = (key: string) => {
    const body = JSON.stringify({ message: chatInput.trim() || 'Ask a question about your documents' });
    return `curl -X POST "${BASE_URL}/api/v1/chat" \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '${body.replace(/'/g, "'\\''")}'`;
  };

  const requestPayloadPreview = useMemo(
    () => JSON.stringify({ message: chatInput.trim() || 'Ask a question about your documents' }, null, 2),
    [chatInput],
  );

  const currentKeyDisplay = revealKeys && developerApiKey ? developerApiKey : maskKey(developerApiKey || '');

  const curlKey = developerApiKey ? currentKeyDisplay : 'sk_live_your_key_here';
  const uploadStatus = uploadLoading ? 'Uploading' : uploadError ? 'Failed' : uploadMessage ? 'Complete' : 'Idle';

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
    <div className="relative min-h-screen overflow-x-clip bg-pure-dark text-white">
      <div ref={contentRef}>
      <div className="pointer-events-none absolute inset-0 mask-grid opacity-20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-radial-soft opacity-90" />

      <header className="site-header sticky top-0 z-40 border-b border-white/10 bg-black/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button
            className="flex items-center gap-3 pressable hover:opacity-90"
            onClick={() => (viewMode === 'landing' ? window.scrollTo({ top: 0 }) : setViewMode('dashboard'))}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal/20 text-teal-light shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-400">RAG-as-a-Service</div>
              <div className="text-xs text-slate-400">Developer platform</div>
            </div>
          </button>

          {viewMode === 'landing' ? (
            <nav className="hidden items-center gap-8 md:flex">
              {navItems.map((item) => (
                <a key={item.label} href={item.href} className="flex items-center text-sm text-slate-300 pressable hover:text-white">
                  {item.label}
                </a>
              ))}
            </nav>
          ) : (
            <div className="hidden items-center gap-3 md:flex">
              <button
                onClick={requestSignOut}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white pressable hover:border-coral hover:bg-white/5"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}

          {viewMode === 'landing' ? (
            <div className="hidden items-center gap-3 md:flex">
              <button
                onClick={(event) => openAuth('login', event)}
                className="rounded-full border border-white/15 px-4 py-2 text-sm text-white pressable hover:border-teal/60 hover:bg-white/5"
              >
                Log In
              </button>
              <button
                onClick={(event) => openAuth('signup', event)}
                className="rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white shadow-glow pressable hover:bg-teal-dark"
              >
                Start Building
              </button>
            </div>
          ) : null}

          <button
            className="inline-flex min-w-11 items-center justify-center rounded-full border border-white/10 p-2 text-white pressable hover:border-teal/60 hover:bg-white/5 md:hidden"
            ref={menuButtonRef}
            onClick={() => setMobileMenuOpen((current) => !current)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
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
                      className="rounded-2xl border border-white/10 bg-deep-slate/80 px-4 py-3 text-sm text-slate-200 pressable hover:border-teal/50"
                    >
                      {item.label}
                    </a>
                  ))}
                  <button
                    onClick={(event) => openAuth('login', event)}
                    className="rounded-2xl border border-white/10 px-4 py-3 text-left text-sm text-slate-200 pressable hover:border-teal/50"
                  >
                    Log In
                  </button>
                  <button
                    onClick={(event) => openAuth('signup', event)}
                    className="rounded-2xl bg-teal px-4 py-3 text-left text-sm font-semibold text-white pressable hover:bg-teal-dark"
                  >
                    Start Building
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <button
                    onClick={requestSignOut}
                    className="rounded-2xl border border-white/10 px-4 py-3 text-left text-sm text-slate-200 pressable hover:border-coral hover:bg-white/5"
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
            className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-14"
          >
            <section className="grid grid-cols-1 items-center gap-12 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-14">
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="relative">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal-light shadow-glow">
                  <ShieldCheck className="h-4 w-4" />
                  Secure retrieval. Instant developer UX.
                </div>
                <h1 className="max-w-4xl text-balance text-5xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
                  Build AI Assistants with Your Data in Minutes.
                </h1>
                <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400 sm:text-xl">
                  Upload docs, generate a secure API key, and instantly get a REST endpoint that answers from your knowledge base and lists its sources.
                </p>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                  <button
                    onClick={(event) => openAuth('signup', event)}
                    className="group inline-flex items-center justify-center gap-2 rounded-full bg-teal px-6 py-3.5 text-base font-semibold text-white shadow-glow pressable hover:bg-teal-dark hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_50px_rgba(10,124,110,0.35)]"
                  >
                    Start Building
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                  </button>
                  <a
                    href="#test-drive"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-base font-semibold text-white pressable hover:border-amber/60 hover:bg-white/10 hover:shadow-glow-amber"
                  >
                    Try the Demo
                    <ChevronRight className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    ['4 formats', 'PDF, TXT, JSON, and Markdown'],
                    ['1 endpoint', 'Chat over plain REST'],
                    ['Per project', 'A separate key for each app'],
                  ].map(([value, label]) => (
                    <div key={label} className="rounded-3xl border border-white/10 bg-deep-slate/75 p-4 shadow-2xl shadow-black/40 backdrop-blur-sm">
                      <div className="text-2xl font-black text-white">{value}</div>
                      <div className="mt-1 text-sm text-slate-400">{label}</div>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.08 }} className="relative">
                <div className="absolute -left-4 -top-4 h-24 w-24 rounded-full bg-teal/20 blur-3xl" />
                <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-amber/15 blur-3xl" />
                <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/80 p-5 shadow-[0_25px_120px_rgba(0,0,0,0.65)] backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Platform Snapshot</div>
                      <div className="mt-1 text-xl font-semibold text-white">Production-ready RAG API</div>
                    </div>
                    <div className="rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-xs text-teal-light">Example</div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <Code2 className="h-4 w-4 text-teal-light" /> REST endpoint
                      </div>
                      <pre className="mt-4 overflow-auto rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-sm leading-6 text-slate-200">
                        <code>{`POST /api/v1/chat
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
                            <span className="text-xs text-slate-400">#{index + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

              </div>
              </motion.div>
            </section>

            <section id="how-it-works" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                    <Sparkles className="h-4 w-4 text-amber" /> How it works
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">From raw knowledge to a secure chat API in three steps.</h2>
                  <p className="mt-4 text-lg leading-8 text-slate-400">
                    The workflow is simple enough for an afternoon build, but structured enough for production teams.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {steps.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <article
                        key={step.title}
                        className="group rounded-[1.75rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm"
>
                        <div className="flex items-center justify-between">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal/20 bg-teal/10 text-teal-light">
                            <Icon className="h-6 w-6" />
                          </div>
                          <div className="text-sm font-mono text-slate-400">0{index + 1}</div>
                        </div>
                        <h3 className="mt-6 text-xl font-semibold text-white">{step.title}</h3>
                        <p className="mt-3 leading-7 text-slate-400">{step.description}</p>
                        <div className="mt-6 h-px w-full bg-gradient-to-r from-teal/70 via-white/10 to-transparent" />
                      </article>
                    );
                  })}
                </div>
              </motion.div>
            </section>

            <section id="test-drive" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber/20 bg-amber/10 px-4 py-2 text-sm text-amber">
                    <MonitorSmartphone className="h-4 w-4" /> Interactive playground
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">Test drive the RAG flow before you ship.</h2>
                  <p className="mt-4 text-lg leading-8 text-slate-400">
                    Pick a question to see how a chat looks. These are scripted examples. Sign up to ask about your own documents.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Sample questions</div>
                  <h3 className="mt-1 text-2xl font-semibold text-white">Pick a question</h3>
                  <div className="mt-6 space-y-3">
                    {demoQuestions.map((item, index) => (
                      <button
                        key={item.question}
                        onClick={() => setDemoIndex(index)}
                        aria-pressed={demoIndex === index}
                        className={`pressable flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-4 text-left text-base ${
                          demoIndex === index ? 'border-teal bg-teal/20 text-white' : 'border-white/10 bg-black/40 text-slate-200 hover:border-teal/60'
                        }`}
                      >
                        {item.question}
                        <ChevronRight className="h-4 w-4 shrink-0 text-teal-light" />
                      </button>
                    ))}
                  </div>
                </div>

                  <div className="flex min-h-[20rem] flex-col rounded-[2rem] border border-white/10 bg-deep-slate/75 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                      <div>
                        <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Chat interface</div>
                        <div className="mt-1 text-2xl font-semibold text-white">Ask the assistant</div>
                      </div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Scripted</div>
                    </div>
                    <div aria-live="polite" className="flex-1 space-y-4 px-6 py-5">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-3xl bg-teal px-4 py-3 text-sm leading-7 text-white">{demoQuestions[demoIndex].question}</div>
                    </div>
                    <motion.div key={demoIndex} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
                      <div className="max-w-[85%] rounded-3xl border border-white/10 bg-black/40 px-4 py-3 text-sm leading-7 text-slate-200">
                        {demoQuestions[demoIndex].answer}
                      </div>
                    </motion.div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>

            <section id="security" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-8 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="inline-flex items-center gap-2 rounded-full border border-coral/20 bg-coral/10 px-4 py-2 text-sm text-coral">
                    <ShieldCheck className="h-4 w-4" /> Security built in
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white">Auth and controls that feel polished, not bolted on.</h2>
                  <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                    Every interaction is tuned for a modern developer workflow: crisp validation, a calm dark UI, and a modal flow that never breaks the page context.
                  </p>
                  <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                      ['Project keys', 'Create a separate API key for each project.'],
                      ['Sources listed', 'Each reply lists the files and pages searched to answer it.'],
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
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Developer snippet</div>
                      <div className="mt-1 text-2xl font-semibold text-white">Ship with one endpoint</div>
                    </div>
                    <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">JSON response</div>
                  </div>
                  <pre className="mt-6 overflow-auto rounded-[1.75rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-7 text-slate-200">
{`{
  "reply": "Use Bearer auth with your project key.",
  "sources": [
    { "source": "API-guide.pdf", "page": 2 }
  ]
}`}
                  </pre>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {['Fast retrieval', 'Secure keys', 'Listed sources'].map((label) => (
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
            className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-10"
          >
            <section className="mb-8 max-w-4xl">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal-light shadow-glow">
                  <Database className="h-4 w-4" /> Developer dashboard
                </div>
                <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl">
                  Manage keys, ingest documents, and test your RAG API.
                </h1>
                <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                  Create an API key for each project. The key in use powers uploads and the chat console.
                </p>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
              {[
                ['Session', userJwt ? 'Active' : 'Signed out'],
                ['API Keys', String(keys.length)],
                ['Active Key', developerApiKey ? 'Ready' : 'None'],
                ['Upload', uploadStatus],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[1.75rem] border border-white/10 bg-deep-slate/80 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="text-sm text-slate-400">{label}</div>
                  <div className="mt-2 text-2xl font-bold text-white">{value}</div>
                </div>
              ))}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="space-y-5">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">API Key Management</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Generate a project key</h2>
                    </div>
                    <button
                      onClick={() => setRevealKeys((current) => !current)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-300 pressable hover:border-teal/50 hover:text-white"
                    >
                      {revealKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {revealKeys ? 'Hide' : 'Reveal'}
                    </button>
                  </div>

                  <form onSubmit={handleGenerateKey} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="project-name" className="mb-2 block text-sm text-slate-300">Project Name</label>
                      <input
                        id="project-name"
                        value={projectName}
                        onChange={(event) => setProjectName(event.target.value)}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-teal focus:shadow-glow"
                        placeholder="Acme AI Assistant"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={keyLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow pressable hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {keyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {keyLoading ? 'Generating...' : 'Generate API Key'}
                    </button>
                  </form>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4">
                    <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Active Developer Key</div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <code className="font-mono text-sm text-white break-all">{currentKeyDisplay}</code>
                      <button
                        onClick={() => developerApiKey && copyText(developerApiKey, 'API key copied to clipboard.')}
                        disabled={!developerApiKey}
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-200 pressable hover:border-teal/50 disabled:cursor-not-allowed disabled:opacity-50"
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
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Knowledge Base Ingestion</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Upload and chunk documents</h2>
                    </div>
                    <div className={`rounded-full px-3 py-1 text-xs ${uploadLoading ? 'bg-amber/20 text-amber' : 'bg-teal/20 text-teal-light'}`}>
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
                    className={`mt-5 cursor-pointer rounded-[1.75rem] border border-dashed p-8 text-center transition-[border-color,background-color,box-shadow] duration-150 ${
                      dragActive ? 'border-teal bg-teal/10' : 'border-teal/30 bg-black/40 hover:border-teal/60 hover:bg-black/55'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.txt,.json,.md"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        event.target.value = ''; // allow choosing the same file again
                        void uploadDocument(file);
                      }}
                    />
                    <UploadCloud className="mx-auto h-10 w-10 text-teal-light" />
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
                      className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 pressable hover:border-teal/50 disabled:cursor-not-allowed disabled:opacity-60"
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
                        role="status"
                        className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${uploadError ? 'border-coral/30 bg-coral/10 text-coral' : 'border-teal/30 bg-teal/10 text-teal-light'}`}
                      >
                        <div className="flex items-start gap-2">
                          {uploadLoading ? (
                            <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                          ) : uploadError ? (
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                          )}
                          <span>{uploadError || uploadMessage}</span>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Active Keys</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">Key table</h2>
                    </div>
                    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">{keys.length} saved</div>
                  </div>

                  <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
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
                                <div className="flex items-center gap-2 whitespace-nowrap">
                                  <button
                                    onClick={() => selectKey(item.apiKey)}
                                    disabled={item.apiKey === developerApiKey}
                                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 pressable hover:border-teal/50 disabled:cursor-default disabled:border-teal/60 disabled:text-teal-light"
                                  >
                                    {item.apiKey === developerApiKey ? 'In use' : 'Use key'}
                                  </button>
                                  <button
                                    onClick={() => copyText(item.apiKey, 'API key copied to clipboard.')}
                                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 pressable hover:border-amber/60"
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
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Live API Playground</div>
                      <h2 className="mt-1 text-2xl font-semibold text-white">RAG chat console</h2>
                    </div>
                    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                      <MessageSquareCode className="h-4 w-4 text-teal-light" />
                      {chatLoading ? 'Typing...' : 'Ready'}
                    </div>
                  </div>

                  <div className="mt-5 flex h-[32rem] max-h-[80vh] flex-col rounded-[1.75rem] border border-white/10 bg-black/35">
                    <div ref={chatLogRef} role="log" aria-label="Chat messages" tabIndex={0} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
                      {chatMessages.map((message) => (
                        <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[90%] whitespace-pre-wrap break-words rounded-3xl px-4 py-3 text-sm leading-7 ${
                              message.role === 'user'
                                ? 'bg-teal text-white shadow-glow'
                                : 'border border-white/10 bg-black/50 text-slate-200'
                            }`}
                          >
                            {message.content}
                            {message.sources?.length ? (
                              <div className="mt-3 border-t border-white/10 pt-2 text-xs leading-5 text-slate-400">
                                <div className="font-semibold text-slate-300">Sources searched</div>
                                <ul>
                                  {message.sources.map((item) => (
                                    <li key={`${item.source}-${item.page}`}>
                                      {item.source}
                                      {item.page ? `, page ${item.page}` : ''}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}
                            
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleChatSubmit} className="border-t border-white/10 p-4">
                      <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-black/55 px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 focus-within:border-teal/60 focus-within:shadow-glow">
                        <input
                          value={chatInput}
                          onChange={(event) => setChatInput(event.target.value)}
                          aria-label="Message"
                          placeholder="Ask about your documents..."
                          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
                        />
                        <button
                          type="submit"
                          disabled={chatLoading || !developerApiKey}
                          className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white pressable hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Send className="h-4 w-4" />
                          Send
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5">
                  <div className="rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-[0.08em] text-slate-400">cURL</div>
                        <h3 className="mt-1 text-xl font-semibold text-white">Request preview</h3>
                      </div>
                      <button
                        onClick={() => copyText(buildCurl(developerApiKey || curlKey), developerApiKey ? 'Request copied with your full API key.' : 'Request copied to clipboard.')}
                        className="pressable inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-200 hover:border-teal/50"
                      >
                        <ClipboardCopy className="h-4 w-4" />
                        Copy
                      </button>
                    </div>
                    <pre className="mt-5 overflow-auto rounded-[1.5rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-7 text-slate-200">
{buildCurl(curlKey)}
                    </pre>
                    <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-4">
                      <div className="mb-2 text-xs uppercase tracking-[0.08em] text-slate-400">JSON payload</div>
                      <pre className="overflow-auto font-mono text-sm leading-7 text-slate-200">{requestPayloadPreview}</pre>
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-teal/15 to-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal/20 text-teal-light">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Session state</div>
                        <div className="mt-1 text-xl font-semibold text-white">Signed in</div>
                      </div>
                    </div>
                    <div className="mt-5 space-y-3 text-sm text-slate-300">
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>Session</span>
                        <span className="font-mono text-white">{userJwt ? 'Active' : 'Signed out'}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>API key</span>
                        <span className="font-mono text-white">{developerApiKey ? 'Ready' : 'None'}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                        <span>Selected key</span>
                        <span className="font-mono text-white">{activeKeyItem ? activeKeyItem.projectName : 'None'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </motion.main>
        )}
      </AnimatePresence>

      </div>

      <Dialog
        open={authOpen}
        onClose={closeAuth}
        labelledBy="auth-title"
        trigger={dialogTrigger}
        backgroundRef={contentRef}
        initialFocusRef={emailInputRef}
        className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/95 shadow-[0_30px_120px_rgba(0,0,0,0.8)]"
      >
<div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="hidden bg-gradient-to-br from-teal/20 via-black to-amber/10 p-8 lg:block">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">
                    <Sparkles className="h-4 w-4 text-amber" /> Secure developer onboarding
                  </div>
                  <h3 className="mt-6 text-4xl font-black tracking-tight text-white">Launch a clean RAG product stack in one flow.</h3>
                  <p className="mt-4 text-base leading-8 text-slate-400">
                    Create an account, then generate an API key for each project from your dashboard.
                  </p>
                  <div className="mt-8 space-y-3 text-sm text-slate-300">
                    {['One account for all your projects', 'API keys for uploads and chat', 'A calm dark interface built for developers'].map((item) => (
                      <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                        <ChevronRight className="h-4 w-4 text-teal-light" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Authentication</div>
                      <h2 id="auth-title" className="mt-2 text-3xl font-bold text-white">{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
                    </div>
                    <button onClick={closeAuth} className="inline-flex min-w-11 items-center justify-center rounded-full border border-white/10 p-2 text-slate-300 pressable hover:border-teal/50 hover:text-white" aria-label="Close authentication modal">
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-2 rounded-2xl border border-white/10 bg-black/30 p-1">
                    {(['signup', 'login'] as const).map((mode) => (
                      <button
                    key={mode}
                    aria-pressed={authMode === mode}
onClick={() => {
                          setAuthMode(mode);
                          setAuthErrors({});
                          setAuthBanner('');
                          setAuthNotice('');
                        }}
                        className={`rounded-xl px-4 py-3 text-sm font-semibold pressable ${authMode === mode ? 'bg-teal text-white shadow-glow' : 'text-slate-400 hover:text-white'}`}
                      >
                        {mode === 'signup' ? 'Sign Up' : 'Log In'}
                      </button>
                    ))}
                  </div>

                  <div role="status">
                    {authNotice ? (
                      <div className="mt-6 rounded-2xl border border-teal/40 bg-teal/10 px-4 py-3 text-sm leading-6 text-teal-light">{authNotice}</div>
                    ) : null}
                  </div>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="auth-email" className="mb-2 block text-sm text-slate-300">Email</label>
                      <input
                        id="auth-email"
                        ref={emailInputRef}
                        autoComplete={'email'}
                        aria-invalid={Boolean(authErrors.email)}
                        aria-describedby={authErrors.email ? 'auth-email-error' : undefined}
                        value={authValues.email}
                        onChange={(event) => setAuthValues((current) => ({ ...current, email: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-teal focus:shadow-glow"
                        placeholder="dev@company.com"
                        type="email"
                      />
                      {authErrors.email ? <p id="auth-email-error" className="mt-2 text-sm text-coral">{authErrors.email}</p> : null}
                    </div>

                    <div>
                      <label htmlFor="auth-password" className="mb-2 block text-sm text-slate-300">Password</label>
                      <input
                        id="auth-password"
                        autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                        aria-invalid={Boolean(authErrors.password)}
                        aria-describedby={authErrors.password ? 'auth-password-error' : undefined}
                        value={authValues.password}
                        onChange={(event) => setAuthValues((current) => ({ ...current, password: event.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-teal focus:shadow-glow"
                        placeholder="Minimum 8 characters"
                        type="password"
                      />
                      {authErrors.password ? <p id="auth-password-error" className="mt-2 text-sm text-coral">{authErrors.password}</p> : null}
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow pressable hover:bg-teal-dark hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_42px_rgba(10,124,110,0.3)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {authLoading ? 'Please wait...' : authMode === 'signup' ? 'Create Account' : 'Log In'}
                    </button>
                  </form>

                  <AnimatePresence mode="wait">
                    {authBanner ? (
                      <motion.div
                    key={authBanner}
                    role="alert"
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
      </Dialog>

      <Dialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        labelledBy="sign-out-title"
        trigger={dialogTrigger}
        backgroundRef={contentRef}
        initialFocusRef={cancelSignOutRef}
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/95 shadow-[0_30px_120px_rgba(0,0,0,0.8)] p-6 sm:p-8"
      >
        <h2 id="sign-out-title" className="text-2xl font-bold text-white">Sign out and remove your keys?</h2>
        <p className="mt-3 leading-7 text-slate-300">
          {keys.length === 1 ? 'Your saved API key' : `Your ${keys.length} saved API keys`} will be removed from this browser, and you can&apos;t view{' '}
          {keys.length === 1 ? 'it' : 'them'} here again. Copy anything you still need first.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelSignOutRef}
            onClick={() => setSignOutOpen(false)}
            className="pressable rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-white hover:bg-white/5"
          >
            Cancel
          </button>
          <button onClick={signOut} className="pressable rounded-full bg-coral px-5 py-2 text-sm font-semibold text-black hover:bg-[#ff7f50]">
            Sign Out
          </button>
        </div>
      </Dialog>

      <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 top-20 z-[60] flex w-[min(92vw,24rem)] flex-col gap-3">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, y: -10 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: 24, y: -10 }}
              className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
                toast.tone === 'success'
                  ? 'border-teal/60 bg-deep-slate/95 text-teal-light'
                  : toast.tone === 'error'
                    ? 'border-coral/60 bg-deep-slate/95 text-coral'
                    : 'border-white/20 bg-deep-slate/95 text-slate-200'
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
    </MotionConfig>
  );
}

export default App;
