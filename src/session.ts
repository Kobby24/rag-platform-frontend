import * as api from './api';

const ACCESS_TOKEN = 'user_jwt';
const REFRESH_TOKEN = 'user_refresh_token';
export const ACTIVE_PROJECT = 'active_project_id';

export function hasSession() {
  return Boolean(localStorage.getItem(ACCESS_TOKEN));
}

export function saveSession(session: api.Session) {
  localStorage.setItem(ACCESS_TOKEN, session.accessToken);
  if (session.refreshToken) localStorage.setItem(REFRESH_TOKEN, session.refreshToken);
  else localStorage.removeItem(REFRESH_TOKEN);
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN);
  localStorage.removeItem(REFRESH_TOKEN);
  localStorage.removeItem(ACTIVE_PROJECT);
}

let refreshing: Promise<string> | null = null;

// Refresh tokens work once, so requests that fail together share one refresh.
function renewAccessToken(expired: unknown): Promise<string> {
  refreshing ??= (async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN);
    if (!refreshToken) throw expired;
    const session = await api.refreshSession(refreshToken);
    // Signed out, or signed in as someone else, while this was in progress.
    if (localStorage.getItem(REFRESH_TOKEN) !== refreshToken) throw expired;
    saveSession(session);
    return session.accessToken;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Runs a call as the logged-in user, renewing an expired login once. */
export async function withSession<T>(call: (accessToken: string) => Promise<T>): Promise<T> {
  const accessToken = localStorage.getItem(ACCESS_TOKEN) ?? '';
  try {
    return await call(accessToken);
  } catch (error) {
    if (!api.isUnauthorized(error)) throw error;
    // Another tab may already have renewed it.
    const current = localStorage.getItem(ACCESS_TOKEN);
    const renewed = current && current !== accessToken ? current : await renewAccessToken(error);
    return call(renewed);
  }
}
