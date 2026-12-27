import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode, RefObject, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

type DialogProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  /** Element that opened the dialog: the panel grows from it and focus returns to it. */
  trigger: HTMLElement | null;
  /** Gets focus if the trigger has gone, such as a button in a deleted row. */
  fallback?: HTMLElement | null;
  initialFocusRef: RefObject<HTMLElement>;
  className: string;
  children: ReactNode;
};

// The panel is centred in the viewport, so the trigger's offset from the
// viewport centre is also its offset from the panel's centre.
function originFrom(trigger: HTMLElement | null) {
  const rect = trigger?.getBoundingClientRect();
  if (!rect || rect.width === 0) return '50% 50%';
  const dx = rect.left + rect.width / 2 - window.innerWidth / 2;
  const dy = rect.top + rect.height / 2 - window.innerHeight / 2;
  return `calc(50% + ${dx}px) calc(50% + ${dy}px)`;
}

export function Dialog({ open, onClose, labelledBy, trigger, fallback, initialFocusRef, className, children }: DialogProps) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const originRef = useRef('50% 50%');
  const wasOpenRef = useRef(false);
  if (open && !wasOpenRef.current) originRef.current = originFrom(trigger);
  wasOpenRef.current = open;

  useEffect(() => {
    if (!open) return;
    const background = document.getElementById('root');
    const { body } = document;
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    background?.setAttribute('inert', '');
    initialFocusRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;
      background?.removeAttribute('inert');
      const next = [trigger, fallbackRef.current].find((element) => element?.isConnected);
      (next ?? document.querySelector('main'))?.focus({ preventScroll: true });
    };
  }, [open, trigger, initialFocusRef]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          className="dialog-scrim fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/70 backdrop-blur-md"
          onClick={onClose}
        >
          <div className="flex min-h-full items-center justify-center p-4">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={labelledBy}
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              style={{ transformOrigin: originRef.current }}
              className={className}
              onClick={(event) => event.stopPropagation()}
            >
              {children}
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
