import { client, USE_MOCK } from './client';
import type { PrayerTheme } from './burdens';

export interface WallPost {
  id: string;
  theme: PrayerTheme;
  body: string;
  excerpt: string;
  createdAt: string;
  authorId: string | null;
  anonymous: boolean;
  prayedCount: number;
  userHasPrayed: boolean;
  hiddenBy: string[];
  answered: boolean;
  answeredNote: string | null;
}

export interface WallFilters {
  theme?: string;
  page?: number;
  pageSize?: number;
}

const MOCK_USER_ID = 'user_mock_1';

function toWallPost(raw: Record<string, unknown>): WallPost {
  const prayedBy = Array.isArray(raw.prayedBy) ? raw.prayedBy : [];
  const hiddenBy = Array.isArray(raw.hiddenBy) ? raw.hiddenBy : [];
  return {
    id: String(raw.id),
    theme: (String(raw.theme || 'other') as PrayerTheme),
    body: String(raw.body || ''),
    excerpt: typeof raw.excerpt === 'string' ? raw.excerpt : String(raw.body || '').slice(0, 200),
    createdAt: String(raw.createdAt || ''),
    authorId: typeof raw.authorId === 'string' ? raw.authorId : null,
    anonymous: Boolean(raw.anonymous),
    prayedCount: typeof raw.prayedCount === 'number' ? raw.prayedCount : 0,
    userHasPrayed: prayedBy.includes(MOCK_USER_ID),
    hiddenBy: hiddenBy as string[],
    answered: Boolean(raw.answered),
    answeredNote: typeof raw.answeredNote === 'string' ? raw.answeredNote : null,
  };
}

export const wallService = {
  async list(filters: WallFilters = {}): Promise<{ items: WallPost[]; total: number }> {
    const qs = new URLSearchParams();
    if (filters.theme) qs.set('theme', filters.theme);
    qs.set('page', String(filters.page || 1));
    qs.set('pageSize', String(filters.pageSize || 20));
    const path = `/api/prayer-wall${qs.toString() ? '?' + qs.toString() : ''}`;
    if (USE_MOCK) {
      const res = await client.get<{ items: Record<string, unknown>[]; total: number }>(path);
      return { items: (res.items || []).map(toWallPost), total: res.total || 0 };
    }
    throw new Error('Prayer wall feed is not yet backed by a real endpoint.');
  },

  async togglePray(id: string): Promise<{ prayed: boolean; count: number }> {
    if (USE_MOCK) {
      const updated = await client.patch<{ prayedBy: string[]; prayedCount: number }>(`/api/prayer-wall/${id}`, {
        action: 'pray',
      });
      return {
        prayed: (updated.prayedBy || []).includes(MOCK_USER_ID),
        count: updated.prayedCount || 0,
      };
    }
    throw new Error('Prayer toggle is not yet backed by a real endpoint.');
  },

  async report(id: string, payload: { reason: string; note?: string }): Promise<void> {
    if (USE_MOCK) {
      await client.patch(`/api/prayer-wall/${id}`, { action: 'report', ...payload });
      return;
    }
    throw new Error('Wall reporting is not yet backed by a real endpoint.');
  },

  async hide(id: string): Promise<void> {
    if (USE_MOCK) {
      await client.patch(`/api/prayer-wall/${id}`, { action: 'hide' });
      return;
    }
    throw new Error('Hiding a wall post is not yet backed by a real endpoint.');
  },

  async shareFromBurden(body: string, theme: PrayerTheme): Promise<WallPost> {
    if (USE_MOCK) {
      const created = await client.post('/api/requests/wall', {
        theme,
        body,
        excerpt: body.slice(0, 200),
        authorId: MOCK_USER_ID,
        anonymous: true,
        prayedCount: 0,
        hiddenBy: [],
        answered: false,
        answeredNote: null,
      });
      return toWallPost(created as Record<string, unknown>);
    }
    const created = await client.post<{ post: Record<string, unknown> }>('/api/requests/wall', {
      theme,
      body,
    });
    return toWallPost(created.post);
  },
};
