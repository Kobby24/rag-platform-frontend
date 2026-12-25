import { beforeEach, expect, test, vi } from 'vitest';
import { clearSession, hasSession, saveSession, withSession } from './session';

const stored = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
  removeItem: (key: string) => stored.delete(key),
});

const expired = () => Object.assign(new Error('expired'), { status: 401 });
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  stored.clear();
  saveSession({ accessToken: 'old', refreshToken: 'refresh-1' });
});

test('requests that expire together share one renewal', async () => {
  const fetch = vi.fn(async () => reply({ access_token: 'new', refresh_token: 'refresh-2' }));
  vi.stubGlobal('fetch', fetch);
  const call = async (token: string) => {
    if (token === 'old') throw expired();
    return token;
  };
  expect(await Promise.all([withSession(call), withSession(call), withSession(call)])).toEqual(['new', 'new', 'new']);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(stored.get('user_refresh_token')).toBe('refresh-2');
});

test('other errors do not renew the login', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(withSession(() => Promise.reject(new Error('busy')))).rejects.toThrow('busy');
  expect(fetch).not.toHaveBeenCalled();
});

test('signing out during a renewal stays signed out', async () => {
  vi.stubGlobal('fetch', async () => {
    clearSession();
    return reply({ access_token: 'new', refresh_token: 'refresh-2' });
  });
  await expect(withSession(() => Promise.reject(expired()))).rejects.toThrow('expired');
  expect(hasSession()).toBe(false);
});
