import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, Sparkles, X } from 'lucide-react';
import { MouseEvent, useEffect, useRef, useState } from 'react';

const navItems = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Test Drive', href: '#test-drive' },
  { label: 'Security', href: '#security' },
];

type HeaderProps = {
  signedIn: boolean;
  onAuth: (mode: 'signup' | 'login', trigger: HTMLElement | null) => void;
  onSignOut: () => void;
};

export function Header({ signedIn, onAuth, onSignOut }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const openAuth = (mode: 'signup' | 'login', event: MouseEvent<HTMLElement>) => {
    // Buttons inside the mobile menu unmount when it closes, so use the menu button instead.
    onAuth(mode, mobileMenuOpen ? menuButtonRef.current : event.currentTarget);
    setMobileMenuOpen(false);
  };

  const signOut = () => {
    setMobileMenuOpen(false);
    onSignOut();
  };

  return (
      <header data-scrolled={scrolled} className="site-header sticky top-0 z-40 bg-black/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button
            className="flex items-center gap-3 pressable hover:opacity-90"
            onClick={() => window.scrollTo({ top: 0 })}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal/20 text-teal-light shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-400">RAG-as-a-Service</div>
              <div className="text-xs text-slate-400">Developer platform</div>
            </div>
          </button>

          {!signedIn ? (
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
                onClick={signOut}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white pressable hover:border-coral hover:bg-white/5"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}

          {!signedIn ? (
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
              {!signedIn ? (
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
                    onClick={signOut}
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
  );
}
