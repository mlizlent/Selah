import { client, USE_MOCK } from './client';

export interface JournalEntry {
  id: string;
  title: string | null;
  body: string;
  date: string;
  verses: string[];
  burdenId: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface SaveJournalInput {
  title?: string | null;
  body: string;
  date?: string;
  verses?: string[];
  burdenId?: string | null;
}

export interface JournalFilters {
  query?: string;
  verse?: string;
}

const MOCK_USER_ID = 'user_mock_1';

interface RawJournalEntry {
  id?: string;
  title?: string | null;
  body?: string;
  date?: string;
  verses?: string[] | null;
  burdenId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  userId?: string | null;
}

function toEntry(raw: RawJournalEntry): JournalEntry {
  return {
    id: raw.id || '',
    title: raw.title ?? null,
    body: raw.body || '',
    date: raw.date || '',
    verses: raw.verses || [],
    burdenId: raw.burdenId ?? null,
    createdAt: raw.createdAt || '',
    updatedAt: raw.updatedAt || '',
    userId: raw.userId ?? MOCK_USER_ID,
  };
}

export const journalService = {
  async list(filters: JournalFilters = {}): Promise<JournalEntry[]> {
    if (USE_MOCK) {
      const all = (await client.get('/api/journal')) as RawJournalEntry[];
      let items = all.map(toEntry).filter((e) => e.userId === MOCK_USER_ID);
      if (filters.query) {
        const q = filters.query.toLowerCase();
        items = items.filter((e) => e.body.toLowerCase().includes(q) || (e.title || '').toLowerCase().includes(q));
      }
      if (filters.verse) {
        items = items.filter((e) => e.verses.some((v) => v.toLowerCase().includes(filters.verse!.toLowerCase())));
      }
      items.sort((a, b) => (b.updatedAt || b.createdAt) < (a.updatedAt || a.createdAt) ? -1 : 1);
      return items;
    }
    throw new Error('Journal list is not yet backed by a real endpoint.');
  },

  async get(id: string): Promise<JournalEntry> {
    if (USE_MOCK) {
      return toEntry(await client.get<RawJournalEntry>(`/api/journal/${id}`));
    }
    throw new Error('Journal entry detail is not yet backed by a real endpoint.');
  },

  async create(input: SaveJournalInput): Promise<JournalEntry> {
    if (USE_MOCK) {
      const created = await client.post<RawJournalEntry>('/api/journal', {
        ...input,
        userId: MOCK_USER_ID,
        verses: input.verses || [],
        burdenId: input.burdenId || null,
      });
      return toEntry(created);
    }
    throw new Error('Journal create is not yet backed by a real endpoint.');
  },

  async update(id: string, input: SaveJournalInput): Promise<JournalEntry> {
    if (USE_MOCK) {
      const updated = await client.patch<RawJournalEntry>(`/api/journal/${id}`, {
        ...input,
        updatedAt: new Date().toISOString(),
        verses: input.verses || [],
        burdenId: input.burdenId || null,
      });
      return toEntry(updated);
    }
    throw new Error('Journal update is not yet backed by a real endpoint.');
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      await client.del(`/api/journal/${id}`);
      return;
    }
    throw new Error('Journal delete is not yet backed by a real endpoint.');
  },
};

export function draftKey(entryId: string | null): string {
  return entryId ? `selah-draft:${entryId}` : 'selah-draft:new';
}

export function loadDraft(entryId: string | null): string | null {
  try {
    return localStorage.getItem(draftKey(entryId));
  } catch {
    return null;
  }
}

export function saveDraft(entryId: string | null, body: string): void {
  try {
    localStorage.setItem(draftKey(entryId), body);
  } catch {
    // ignore
  }
}

export function clearDraft(entryId: string | null): void {
  try {
    localStorage.removeItem(draftKey(entryId));
  } catch {
    // ignore
  }
}
