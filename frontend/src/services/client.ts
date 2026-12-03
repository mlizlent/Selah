import { api } from '@/lib/api';

export const USE_MOCK = (import.meta.env.VITE_API_MOCK ?? 'true') === 'true';

export interface ApiClient {
  get<T = unknown>(path: string): Promise<T>;
  post<T = unknown>(path: string, body?: unknown): Promise<T>;
  patch<T = unknown>(path: string, body?: unknown): Promise<T>;
  del<T = unknown>(path: string): Promise<T>;
}

export const realClient: ApiClient = api;

function storeKey(path: string): string {
  const base = path.replace(/\?.*$/, '').replace(/\/+$/, '');
  return `selah-mock:${base.replace(/\//g, ':')}`;
}

function loadStore(path: string): Record<string, unknown>[] {
  try {
    const raw = localStorage.getItem(storeKey(path));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveStore(path: string, data: Record<string, unknown>[]): void {
  try {
    localStorage.setItem(storeKey(path), JSON.stringify(data));
  } catch {
    // ignore (quota exceeded, private mode, etc.)
  }
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

/**
 * In-memory mock adapter backed by localStorage. Same interface as the real
 * client so the UI can be built and tested without a running backend. Set
 * VITE_API_MOCK=false to swap to real endpoints.
 *
 * Path conventions (first two segments = resource, optional third = id):
 *   GET    /api/:resource              -> list (?theme=, ?page=, ?pageSize=)
 *   GET    /api/:resource/:id          -> single item
 *   POST   /api/:resource              -> create
 *   PATCH  /api/:resource/:id          -> update (body may include {action})
 *   DELETE /api/:resource/:id          -> delete
 */
export class MockClient implements ApiClient {
  async get<T = unknown>(path: string): Promise<T> {
    const base = path.replace(/\?.*$/, '');
    const store = loadStore(base);
    const segments = base.split('/').filter(Boolean);
    const params = new URLSearchParams(path.split('?')[1] || '');

    if (segments.length === 3) {
      const item = store.find((i) => i.id === segments[2]);
      if (!item) throw Object.assign(new Error('Not found'), { status: 404 });
      return item as unknown as T;
    }

    let filtered = store;
    const theme = params.get('theme');
    if (theme) filtered = filtered.filter((i) => i.theme === theme || i.category === theme);
    const page = Math.max(Number(params.get('page') || '1'), 1);
    const pageSize = Math.max(Number(params.get('pageSize') || '20'), 1);
    const sorted = [...filtered].sort(
      (a, b) => String(b.createdAt || b.created_at || '') < String(a.createdAt || a.created_at || '') ? -1 : 1,
    );
    const from = (page - 1) * pageSize;
    return {
      items: sorted.slice(from, from + pageSize),
      total: filtered.length,
      page,
      pageSize,
    } as unknown as T;
  }

  async post<T = unknown>(path: string, body?: unknown): Promise<T> {
    const base = path.replace(/\?.*$/, '').replace(/\/+$/, '');
    const segments = base.split('/').filter(Boolean);
    if (segments.length < 2 || segments.length > 3) throw Object.assign(new Error('Method not allowed'), { status: 405 });
    const store = loadStore(base);
    const item = { ...((body as object) || {}), id: uid(), createdAt: now(), updatedAt: now() };
    store.push(item);
    saveStore(base, store);
    return item as unknown as T;
  }

  async patch<T = unknown>(path: string, body?: unknown): Promise<T> {
    const base = path.replace(/\?.*$/, '').replace(/\/+$/, '');
    const segments = base.split('/').filter(Boolean);
    if (segments.length !== 3) throw Object.assign(new Error('Method not allowed'), { status: 405 });
    const store = loadStore(base);
    const idx = store.findIndex((i) => i.id === segments[2]);
    if (idx === -1) throw Object.assign(new Error('Not found'), { status: 404 });
    const updated = { ...store[idx], ...((body as object) || {}), updatedAt: now() };
    store[idx] = updated;
    saveStore(base, store);
    return updated as unknown as T;
  }

  async del<T = unknown>(path: string): Promise<T> {
    const base = path.replace(/\?.*$/, '').replace(/\/+$/, '');
    const segments = base.split('/').filter(Boolean);
    if (segments.length !== 3) throw Object.assign(new Error('Method not allowed'), { status: 405 });
    const store = loadStore(base);
    const filtered = store.filter((i) => i.id !== segments[2]);
    if (filtered.length === store.length) throw Object.assign(new Error('Not found'), { status: 404 });
    saveStore(base, filtered);
    return undefined as unknown as T;
  }
}

export const mockClient = new MockClient();

export const client: ApiClient = USE_MOCK ? mockClient : realClient;
