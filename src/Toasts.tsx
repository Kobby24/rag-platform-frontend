import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export type ToastTone = 'success' | 'error' | 'info';
export type Toast = { id: number; tone: ToastTone; title: string; message: string };

// Rendered outside the page so toasts are still announced while a dialog is open.
export function Toasts({ toasts, onClose }: { toasts: Toast[]; onClose: (id: number) => void }) {
  return createPortal(
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col gap-3 sm:right-auto sm:w-96">
      <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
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
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" />
                ) : toast.tone === 'error' ? (
                  <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
                ) : (
                  <Info className="mt-1 h-4 w-4 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{toast.title}</div>
                  <div className="text-sm leading-relaxed opacity-90">{toast.message}</div>
                </div>
                <button
                  onClick={() => onClose(toast.id)}
                  aria-label={`Dismiss: ${toast.title}`}
                  className="pressable -my-2 -mr-2 inline-flex min-w-11 shrink-0 items-center justify-center rounded-full text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
