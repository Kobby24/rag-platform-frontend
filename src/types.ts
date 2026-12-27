import type { ToastTone } from '../Toasts';

/** Runs an API call with the current login. */
export type Run = <T>(call: (accessToken: string) => Promise<T>) => Promise<T>;
export type AddToast = (tone: ToastTone, title: string, message: string) => void;
