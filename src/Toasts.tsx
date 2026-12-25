import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, ClipboardCopy } from 'lucide-react';
import { createPortal } from 'react-dom';

export type ToastTone = 'success' | 'error' | 'info';
export type Toast = { id: number; tone: ToastTone; title: string; message: string };

// Rendered outside the page so toasts are still announced while a dialog is open.
export function Toasts({ toasts }: { toasts: Toast[] }) {
  return createPortal(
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
    </div>,
    document.body,
  );
}
