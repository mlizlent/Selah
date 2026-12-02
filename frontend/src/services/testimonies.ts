import { api } from '@/lib/api';
import { client, USE_MOCK } from './client';

export type TestimonyStatus = 'pending' | 'approved' | 'rejected' | 'removed';

export interface CrisisResource {
  name: string;
  type: string;
  contact: string;
  hours: string | null;
  languages: string[];
  description: string;
}

export interface Testimony {
  id: string;
  authorName: string | null;
  anonymous: boolean;
  title: string;
  body: string;
  status: TestimonyStatus;
  crisisFlagged: boolean;
  userId: string | null;
  reportsCount: number;
  createdAt: string;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

export interface CreateTestimonyInput {
  title: string;
  body: string;
  anonymous: boolean;
  name?: string;
}

interface BackendTestimony {
  id: string;
  author_name: string | null;
  title: string;
  body: string;
  approved: boolean;
  status: TestimonyStatus;
  crisis_flagged: boolean;
  user_id: string | null;
  reports_count: number;
  created_at: string;
  crisisFlagged?: boolean;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

function adaptFromBackend(t: BackendTestimony): Testimony {
  return {
    id: t.id,
    authorName: t.author_name,
    anonymous: t.author_name == null,
    title: t.title,
    body: t.body,
    status: t.status,
    crisisFlagged: t.crisis_flagged,
    userId: t.user_id,
    reportsCount: t.reports_count,
    createdAt: t.created_at,
    crisisMessage: t.crisisMessage,
    crisisResources: t.crisisResources,
  };
}

const MOCK_USER_ID = 'user_mock_1';

export const testimoniesService = {
  async list(): Promise<Testimony[]> {
    if (USE_MOCK) {
      const all = (await client.get('/api/testimonies')) as Record<string, unknown>[];
      return all
        .filter((t) => t.status === 'approved')
        .map((t) => adaptFromBackend(t as unknown as BackendTestimony));
    }
    const res = await api.get<{ testimonies: BackendTestimony[] }>('/api/testimonies');
    return (res.testimonies || []).map(adaptFromBackend);
  },

  async listMine(): Promise<Testimony[]> {
    if (USE_MOCK) {
      const all = (await client.get('/api/testimonies')) as Record<string, unknown>[];
      return all
        .filter((t) => t.user_id === MOCK_USER_ID || t.userId === MOCK_USER_ID || t.userId == null)
        .map((t) => adaptFromBackend(t as unknown as BackendTestimony));
    }
    const res = await api.get<{ testimonies: BackendTestimony[] }>('/api/testimonies/mine');
    return (res.testimonies || []).map(adaptFromBackend);
  },

  async create(input: CreateTestimonyInput): Promise<{
    testimony: Testimony;
    crisisFlagged?: boolean;
    crisisMessage?: string;
    crisisResources?: CrisisResource[];
  }> {
    if (USE_MOCK) {
      const created = await client.post('/api/testimonies', {
        author_name: input.anonymous ? null : (input.name || null),
        title: input.title.trim(),
        body: input.body.trim(),
        anonymous: input.anonymous,
        userId: MOCK_USER_ID,
        status: 'pending',
      });
      return { testimony: adaptFromBackend(created as BackendTestimony) };
    }
    const res = await api.post<{
      testimony: BackendTestimony;
      crisisFlagged?: boolean;
      crisisMessage?: string;
      crisisResources?: CrisisResource[];
    }>('/api/testimonies', {
      author_name: input.anonymous ? null : (input.name || null),
      title: input.title.trim(),
      body: input.body.trim(),
      anonymous: input.anonymous,
    });
    return { testimony: adaptFromBackend(res.testimony), crisisFlagged: res.crisisFlagged, crisisMessage: res.crisisMessage, crisisResources: res.crisisResources };
  },

  async report(id: string, payload: { reason: string; note?: string }): Promise<void> {
    if (USE_MOCK) {
      await client.patch(`/api/testimonies/${id}`, { action: 'report', ...payload });
      return;
    }
    await api.post(`/api/testimonies/${id}/report`, { reason: payload.reason, note: payload.note || null });
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      await client.del(`/api/testimonies/${id}`);
      return;
    }
    await api.del(`/api/testimonies/${id}`);
  },
};
