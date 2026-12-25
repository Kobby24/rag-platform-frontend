export const BASE_URL = 'https://rag-platform-backend.onrender.com';

type JsonRecord = Record<string, unknown>;

export type ChatSource = { source: string; page: number | null };

// The backend (FastAPI) puts errors in `detail`: a string, or a list of validation errors.
function extractErrorMessage(payload: unknown): string | null {
  if (typeof payload === 'string') return payload.trim() || null;
  if (!payload || typeof payload !== 'object') return null;
  const { detail, message } = payload as JsonRecord;
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail)) {
    const messages = detail.map((item) => (item as JsonRecord | null)?.msg).filter((msg) => typeof msg === 'string');
    if (messages.length) return messages.join('. ');
  }
  return typeof message === 'string' && message ? message : null;
}

async function request<T = JsonRecord>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    const message = extractErrorMessage(payload) || response.statusText || 'Request failed. Please try again.';

    throw Object.assign(new Error(message), {
      status: response.status,
      body: payload,
    });
  }

  return payload as T;
}

export function extractAccessToken(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as JsonRecord;
  const candidates = [
    record.access_token,
    record.accessToken,
    record.token,
    record.jwt,
    (record.data as JsonRecord | undefined)?.access_token,
    (record.data as JsonRecord | undefined)?.accessToken,
    (record.data as JsonRecord | undefined)?.token,
  ];

  const value = candidates.find((item) => typeof item === 'string' && item.length > 0);
  return typeof value === 'string' ? value : null;
}

export function extractApiKey(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as JsonRecord;
  const candidates = [
    record.api_key,
    record.apiKey,
    record.key,
    (record.data as JsonRecord | undefined)?.api_key,
    (record.data as JsonRecord | undefined)?.apiKey,
    (record.data as JsonRecord | undefined)?.key,
  ];

  const value = candidates.find((item) => typeof item === 'string' && item.length > 0);
  return typeof value === 'string' ? value : null;
}

export function extractMessage(payload: unknown): string | null {
  const message = (payload as JsonRecord | null)?.message;
  return typeof message === 'string' && message ? message : null;
}

export function extractSources(payload: unknown): ChatSource[] {
  const sources = (payload as JsonRecord | null)?.sources;
  if (!Array.isArray(sources)) return [];
  return sources
    .filter((item) => item && typeof item.source === 'string')
    .map((item) => ({ source: item.source, page: typeof item.page === 'number' ? item.page : null }));
}

export async function register(email: string, password: string) {
  return request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export async function login(email: string, password: string) {
  return request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export async function generateKey(userJwt: string, projectName: string) {
  return request('/api/v1/generate-key', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${userJwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ project_name: projectName }),
  });
}

export async function uploadFile(developerApiKey: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);

  return request('/api/v1/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${developerApiKey}`,
    },
    body: formData,
  });
}

export async function chat(developerApiKey: string, message: string) {
  return request('/api/v1/chat', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${developerApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });
}
