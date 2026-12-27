import type { Session } from './api';

export type EmailLink = { kind: 'reset'; session: Session } | { kind: 'verified' } | { kind: 'error'; message: string };

/** Reads what Supabase adds to the address when someone opens a link from an email. */
export function parseEmailLink(hash: string): EmailLink | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.get('error') || params.get('error_code')) {
    return { kind: 'error', message: params.get('error_description') || 'This link is not valid any more.' };
  }
  const accessToken = params.get('access_token');
  if (!accessToken) return null;
  if (params.get('type') === 'recovery') {
    return { kind: 'reset', session: { accessToken, refreshToken: params.get('refresh_token') } };
  }
  return { kind: 'verified' };
}

/** Reads the link once and removes its tokens from the address bar and history. */
export function takeEmailLink(): EmailLink | null {
  const link = parseEmailLink(window.location.hash);
  if (link) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return link;
}
