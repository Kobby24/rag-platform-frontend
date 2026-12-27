import { afterEach, expect, test, vi } from 'vitest';
import * as api from './api';

afterEach(() => vi.unstubAllGlobals());

function respond(body: unknown, status = 200) {
  const fetch = vi.fn(async (_url: string, _options: RequestInit) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

test('shows the reason the server gives', async () => {
  respond({ detail: 'The AI service is busy right now.' }, 503);
  await expect(api.chat('t', 'p', 'hi', [])).rejects.toThrow('The AI service is busy right now.');
  respond({ detail: [{ msg: 'Too short' }, { msg: 'Too odd' }] }, 422);
  await expect(api.listProjects('t')).rejects.toThrow('Too short. Too odd');
});

test('explains a lost connection', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
  await expect(api.listProjects('t')).rejects.toThrow('Could not reach the server');
});

test('chat names the project and never needs its key', async () => {
  const fetch = respond({ reply: 'Yes', sources: [{ source: 'a.pdf', page: 2 }, { bad: true }] });
  expect(await api.chat('login', 'project-1', 'hi', [])).toEqual({ reply: 'Yes', sources: [{ source: 'a.pdf', page: 2 }] });
  expect(fetch.mock.calls[0][1].headers).toMatchObject({ Authorization: 'Bearer login', 'X-Project-Id': 'project-1' });
});

test('file names are safe in addresses', async () => {
  const fetch = respond({});
  await api.deleteFile('t', 'p', 'a&b #1.txt');
  expect(fetch.mock.calls[0][0]).toContain('/files?name=a%26b%20%231.txt');
});
