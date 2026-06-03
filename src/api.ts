export const BASE_URL = 'https://rag-platform-backend.onrender.com';

type JsonRecord = Record<string, unknown>;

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
    const message =
      (payload && typeof payload === 'object' && 'message' in payload && String((payload as JsonRecord).message)) ||
      (typeof payload === 'string' && payload) ||
      response.statusText ||
      'Request failed';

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
