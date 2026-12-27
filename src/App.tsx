import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import * as api from './api';
import { AuthDialog, AuthMode } from './AuthDialog';
import { Dashboard } from './dashboard/Dashboard';
import { takeEmailLink } from './emailLink';
import { Header } from './Header';
import { Landing } from './Landing';
import { clearSession, hasSession, saveSession } from './session';
import { Toast, Toasts, ToastTone } from './Toasts';
import { spring } from './ui';

// Read before the first render, because reading it also cleans the address bar.
const emailLink = takeEmailLink();

type AuthState = { open: boolean; mode: AuthMode; notice: string; trigger: HTMLElement | null };

function firstAuthState(): AuthState {
  const closed = { open: false, mode: 'signup' as const, notice: '', trigger: null };
  if (emailLink?.kind === 'reset') return { ...closed, open: true, mode: 'reset' };
  if (emailLink?.kind === 'error') {
    return { ...closed, open: true, mode: 'login', notice: `${emailLink.message}. If you were resetting your password, request a new link.` };
  }
  if (emailLink?.kind === 'verified' && !hasSession()) {
    return { ...closed, open: true, mode: 'login', notice: 'Your email is verified. You can log in now.' };
  }
  return closed;
}

export default function App() {
  const [signedIn, setSignedIn] = useState(hasSession);
  const [auth, setAuth] = useState(firstAuthState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(1);

  // Follow a sign out or sign in made in another tab.
  useEffect(() => {
    const sync = () => setSignedIn(hasSession());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const closeToast = (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id));

  const addToast = (tone: ToastTone, title: string, message: string) => {
    const id = nextToastId.current++;
    setToasts((current) => [...current, { id, tone, title, message }]);
    // Problems stay until they are closed.
    if (tone !== 'error') window.setTimeout(() => closeToast(id), 6000);
  };

  const openAuth = (mode: AuthMode, trigger: HTMLElement | null) => setAuth({ open: true, mode, notice: '', trigger });

  const handleSignedIn = (session: api.Session, isNew: boolean) => {
    saveSession(session);
    setSignedIn(true);
    setAuth((current) => ({ ...current, open: false }));
    // The dashboard itself shows that a login worked.
    if (isNew) addToast('success', 'Account created', 'Create your first project to get started.');
  };

  const handleSignOut = () => {
    clearSession();
    setSignedIn(false);
    addToast('info', 'Signed out', 'Your projects will be here when you log back in.');
  };

  const handleExpired = () => {
    if (!hasSession()) return; // Already signed out: a late reply from an earlier request.
    clearSession();
    setSignedIn(false);
    setAuth({ open: true, mode: 'login', notice: 'Your session has expired. Please log in again.', trigger: null });
  };

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      <div className="relative min-h-screen overflow-x-clip bg-pure-dark text-white">
        <div className="mask-grid pointer-events-none absolute inset-0 opacity-20" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-radial-soft opacity-90" />
        <Header signedIn={signedIn} onAuth={openAuth} onSignOut={handleSignOut} />
        <AnimatePresence mode="wait">
          {signedIn ? (
            <Dashboard key="dashboard" onExpired={handleExpired} addToast={addToast} />
          ) : (
            <Landing key="landing" onSignUp={(trigger) => openAuth('signup', trigger)} />
          )}
        </AnimatePresence>
      </div>
      <AuthDialog
        open={auth.open}
        mode={auth.mode}
        notice={auth.notice}
        trigger={auth.trigger}
        resetSession={emailLink?.kind === 'reset' ? emailLink.session : null}
        onMode={(mode, notice = '') => {
          // A new password ends the old login on this device too.
          if (auth.mode === 'reset' && notice) {
            clearSession();
            setSignedIn(false);
          }
          setAuth((current) => ({ ...current, mode, notice }));
        }}
        onSignedIn={handleSignedIn}
        onClose={() => setAuth((current) => ({ ...current, open: false }))}
      />
      <Toasts toasts={toasts} onClose={closeToast} />
    </MotionConfig>
  );
}
