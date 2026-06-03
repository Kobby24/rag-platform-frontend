const BASE = 'https://rag-platform-backend.onrender.com';

async function request(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Accept': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text();
    let body: any = text;
    try { body = JSON.parse(text); } catch {}
    const err = new Error(body?.message || res.statusText || 'Request failed');
    (err as any).status = res.status;
    (err as any).body = body;
    throw err;
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text();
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

export async function generateKey(token: string) {
  return request('/api/v1/generate-key', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}

export async function uploadFile(token: string, file: File) {
  const fd = new FormData();
  fd.append('file', file);
  return fetch(`${BASE}/api/v1/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  }).then(async (res) => {
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  });
}

export async function chatWithApiKey(apiKey: string, query: string) {
  return request('/api/v1/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
}

export default { BASE };
