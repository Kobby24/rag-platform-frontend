// Critically damped: settles smoothly without overshoot and can be interrupted.
export const spring = { type: 'spring', bounce: 0, duration: 0.35 } as const;

export const card = 'rounded-[2rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30 backdrop-blur-sm';
export const eyebrow = 'text-xs uppercase tracking-[0.08em] text-slate-400';
export const input =
  'w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-teal focus:shadow-glow';
export const primaryButton =
  'pressable inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal px-4 py-3.5 text-base font-semibold text-white shadow-glow hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60';
export const pillButton =
  'pressable inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-slate-200 hover:border-teal/50 disabled:cursor-not-allowed disabled:opacity-60';
export const dialogPanel =
  'relative w-full overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/95 shadow-[0_30px_120px_rgba(0,0,0,0.8)]';

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Request failed. Please try again.';
}
