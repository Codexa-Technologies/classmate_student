const BASE = 'http://127.0.0.1:4787/api';

function token() { return localStorage.getItem('nx_token') || ''; }

async function req<T>(method: string, path: string, body?: unknown, isForm = false): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${token()}` };
  if (!isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isForm ? (body as FormData) : body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Request failed');
  return json.data as T;
}

export const api = {
  get:    <T>(path: string)                  => req<T>('GET',    path),
  post:   <T>(path: string, body?: unknown)  => req<T>('POST',   path, body),
  patch:  <T>(path: string, body?: unknown)  => req<T>('PATCH',  path, body),
  delete: <T>(path: string)                  => req<T>('DELETE', path),
  upload: <T>(path: string, form: FormData)  => req<T>('POST',   path, form, true),
};

export default api;
