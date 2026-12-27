import { ChevronRight, X } from 'lucide-react';
import { FormEvent, RefObject, useRef, useState } from 'react';
import * as api from './api';
import { Dialog } from './Dialog';
import { dialogPanel, errorMessage, eyebrow, input, primaryButton } from './ui';

export type AuthMode = 'signup' | 'login' | 'forgot' | 'reset';

type AuthFormProps = {
  mode: AuthMode;
  notice: string;
  /** The login from a password reset link. */
  resetSession: api.Session | null;
  onMode: (mode: AuthMode, notice?: string) => void;
  onSignedIn: (session: api.Session, isNew: boolean) => void;
  onClose: () => void;
};

const text = {
  signup: { title: 'Create your account', action: 'Create Account' },
  login: { title: 'Welcome back', action: 'Log In' },
  forgot: { title: 'Reset your password', action: 'Email me a link' },
  reset: { title: 'Choose a new password', action: 'Save password' },
};

export function AuthDialog({ open, trigger, ...form }: AuthFormProps & { open: boolean; trigger: HTMLElement | null }) {
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  return (
    <Dialog
      open={open}
      onClose={form.onClose}
      labelledBy="auth-title"
      trigger={trigger}
      initialFocusRef={firstFieldRef}
      className={`${dialogPanel} max-w-3xl`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="hidden bg-gradient-to-br from-teal/20 via-black to-amber/10 p-8 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">
            <img src="/favicon.svg" alt="" className="h-4 w-4" /> Secure developer onboarding
          </div>
          <h3 className="mt-6 text-4xl font-black tracking-tight text-white">Launch a clean RAG product stack in one flow.</h3>
          <p className="mt-4 text-base leading-relaxed text-slate-400">
            Create an account, then generate an API key for each project from your dashboard.
          </p>
          <div className="mt-8 space-y-3 text-sm text-slate-300">
            {['One account for all your projects', 'API keys for uploads and chat', 'A calm dark interface built for developers'].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                <ChevronRight className="h-4 w-4 shrink-0 text-teal-light" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <AuthForm {...form} firstFieldRef={firstFieldRef} />
      </div>
    </Dialog>
  );
}

function AuthForm({
  mode,
  notice,
  resetSession,
  onMode,
  onSignedIn,
  onClose,
  firstFieldRef,
}: AuthFormProps & { firstFieldRef: RefObject<HTMLInputElement> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState('');
  const [loading, setLoading] = useState(false);
  const needsEmail = mode !== 'reset';
  const needsPassword = mode !== 'forgot';
  const choosingPassword = mode === 'signup' || mode === 'reset';

  const changeMode = (next: AuthMode, message?: string) => {
    setErrors({});
    setFailure('');
    setPassword('');
    onMode(next, message);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure('');
    const found: typeof errors = {};
    if (needsEmail && !/^\S+@\S+\.\S+$/.test(email)) found.email = 'Enter a valid email address.';
    if (needsPassword && choosingPassword && password.length < 8) found.password = 'Password must be at least 8 characters.';
    if (needsPassword && !password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      if (mode === 'forgot') {
        changeMode('login', await api.forgotPassword(email));
      } else if (mode === 'reset') {
        if (!resetSession) throw new Error('This reset link has expired. Request a new one.');
        changeMode('login', await api.resetPassword(resetSession, password));
      } else {
        const response = await (mode === 'signup' ? api.register : api.login)(email, password);
        const session = api.extractSession(response);
        if (session) onSignedIn(session, mode === 'signup');
        // The account exists but the email must be verified before logging in.
        else if (mode === 'signup') changeMode('login', api.extractMessage(response) || 'Check your email to verify your account, then log in.');
        else throw new Error('Login did not complete. Please try again.');
      }
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className={eyebrow}>Your account</div>
          <h2 id="auth-title" className="mt-2 text-3xl font-bold text-white">
            {text[mode].title}
          </h2>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="pressable inline-flex min-w-11 items-center justify-center rounded-full border border-white/10 p-2 text-slate-300 hover:border-teal/50 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {mode === 'signup' || mode === 'login' ? (
        <div className="mt-6 grid grid-cols-2 rounded-2xl border border-white/10 bg-black/30 p-1">
          {(['signup', 'login'] as const).map((item) => (
            <button
              key={item}
              aria-pressed={mode === item}
              onClick={() => changeMode(item)}
              className={`pressable rounded-xl px-4 py-3 text-sm font-semibold ${mode === item ? 'bg-teal text-white shadow-glow' : 'text-slate-400 hover:text-white'}`}
            >
              {item === 'signup' ? 'Sign Up' : 'Log In'}
            </button>
          ))}
        </div>
      ) : null}

      <div role="status">
        {notice ? (
          <div className="mt-6 rounded-2xl border border-teal/40 bg-teal/10 px-4 py-3 text-sm leading-relaxed text-teal-light">{notice}</div>
        ) : null}
      </div>
      {mode === 'forgot' ? <p className="mt-4 leading-relaxed text-slate-300">Enter your email and we will send you a link.</p> : null}

      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        {needsEmail ? (
          <div>
            <label htmlFor="auth-email" className="mb-2 block text-sm text-slate-300">
              Email
            </label>
            <input
              id="auth-email"
              ref={firstFieldRef}
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'auth-email-error' : undefined}
              placeholder="dev@company.com"
              className={input}
            />
            {errors.email ? (
              <p id="auth-email-error" className="mt-2 text-sm text-coral">
                {errors.email}
              </p>
            ) : null}
          </div>
        ) : null}

        {needsPassword ? (
          <div>
            <label htmlFor="auth-password" className="mb-2 block text-sm text-slate-300">
              {mode === 'reset' ? 'New password' : 'Password'}
            </label>
            <input
              id="auth-password"
              ref={needsEmail ? undefined : firstFieldRef}
              type="password"
              autoComplete={choosingPassword ? 'new-password' : 'current-password'}
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'auth-password-error' : undefined}
              placeholder={choosingPassword ? 'Minimum 8 characters' : 'Your password'}
              className={input}
            />
            {errors.password ? (
              <p id="auth-password-error" className="mt-2 text-sm text-coral">
                {errors.password}
              </p>
            ) : null}
          </div>
        ) : null}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading ? 'Please wait...' : text[mode].action}
        </button>
      </form>

      {failure ? (
        <div role="alert" className="mt-4 rounded-2xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm leading-relaxed text-coral">
          {failure}
        </div>
      ) : null}

      {mode === 'login' ? (
        <button onClick={() => changeMode('forgot')} className="pressable mt-2 text-sm text-teal-light hover:text-white">
          Forgot your password?
        </button>
      ) : null}
      {mode === 'forgot' || mode === 'reset' ? (
        <button onClick={() => changeMode('login')} className="pressable mt-2 text-sm text-teal-light hover:text-white">
          Back to log in
        </button>
      ) : null}
      {mode === 'signup' ? (
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          By creating an account you agree to the{' '}
          <a href="/terms.html" target="_blank" rel="noopener" className="text-teal-light underline">
            terms
          </a>{' '}
          and{' '}
          <a href="/privacy.html" target="_blank" rel="noopener" className="text-teal-light underline">
            privacy policy
          </a>
          .
        </p>
      ) : null}
    </div>
  );
}
