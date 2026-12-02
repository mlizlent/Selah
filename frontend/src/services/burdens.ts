import { api } from '@/lib/api';
import { client, USE_MOCK } from './client';

export type PrayerTheme =
  | 'anxiety'
  | 'grief'
  | 'health'
  | 'family'
  | 'finances'
  | 'faith'
  | 'other';

export type FollowUpStatus = 'open' | 'still-waiting' | 'answered' | 'not-as-hoped' | 'closed';

export interface CrisisResource {
  name: string;
  type: string;
  contact: string;
  hours: string | null;
  languages: string[];
  description: string;
}

export interface PrayerRequest {
  id: string;
  name: string | null;
  anonymous: boolean;
  theme: PrayerTheme;
  body: string;
  status: FollowUpStatus;
  answeredNote: string | null;
  answeredAt: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string | null;
  onWall: boolean;
  crisisFlagged?: boolean;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

export interface CreatePrayerInput {
  theme: PrayerTheme;
  body: string;
  anonymous: boolean;
  name?: string;
  shareWall?: boolean;
}

export interface UpdateStatusInput {
  status: FollowUpStatus;
  answeredNote?: string;
}

export const PRAYER_THEMES: { value: PrayerTheme; label: string; blurb: string }[] = [
  { value: 'anxiety', label: 'Anxiety & fear', blurb: 'When worry feels heavy' },
  { value: 'grief', label: 'Grief & loss', blurb: 'Mourning what was loved' },
  { value: 'health', label: 'Health & healing', blurb: 'Body, mind, recovery' },
  { value: 'family', label: 'Family', blurb: 'Conflict, love, and home' },
  { value: 'finances', label: 'Finances', blurb: 'Provision and pressure' },
  { value: 'faith', label: 'Faith', blurb: 'Doubt, trust, and direction' },
  { value: 'other', label: 'Something else', blurb: 'Whatever is on your heart' },
];

export const FOLLOW_UP_STATUSES: { value: FollowUpStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'still-waiting', label: 'Still waiting' },
  { value: 'answered', label: 'Answered' },
  { value: 'not-as-hoped', "label": "It didn't turn out how I hoped" },
  { value: 'closed', label: 'Closed' },
];

export function prayerThemeLabel(theme: PrayerTheme): string {
  return PRAYER_THEMES.find((t) => t.value === theme)?.label || theme;
}

export function followUpLabel(status: FollowUpStatus): string {
  return FOLLOW_UP_STATUSES.find((s) => s.value === status)?.label || status;
}

interface BackendPrayerRequest {
  id: string;
  name: string | null;
  category: string;
  body: string;
  status: string;
  prayed_note: string | null;
  created_at: string;
  prayed_at: string | null;
  user_id: string | null;
  crisisFlagged?: boolean;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

function toBackendStatus(status: FollowUpStatus): string {
  return {
    open: 'pending',
    'still-waiting': 'praying',
    answered: 'prayed',
    'not-as-hoped': 'pending',
    closed: 'pending',
  }[status];
}

function fromBackendStatus(status: string): FollowUpStatus {
  switch (status) {
    case 'praying':
      return 'still-waiting';
    case 'prayed':
      return 'answered';
    default:
      return 'open';
  }
}

function adaptFromBackend(r: BackendPrayerRequest): PrayerRequest {
  return {
    id: r.id,
    name: r.name,
    anonymous: r.name == null,
    theme: (r.category as PrayerTheme) || 'other',
    body: r.body,
    status: fromBackendStatus(r.status),
    answeredNote: r.prayed_note,
    answeredAt: r.prayed_at,
    createdAt: r.created_at,
    updatedAt: r.created_at,
    userId: r.user_id,
    onWall: false,
    crisisFlagged: r.crisisFlagged,
    crisisMessage: r.crisisMessage,
    crisisResources: r.crisisResources,
  };
}

const MOCK_USER_ID = 'user_mock_1';

function isMine(r: PrayerRequest): boolean {
  return r.userId === MOCK_USER_ID || r.userId == null;
}

export const burdensService = {
  async create(input: CreatePrayerInput) {
    if (USE_MOCK) {
      const created = await client.post('/api/prayer-requests', {
        name: input.anonymous ? null : (input.name || null),
        anonymous: input.anonymous,
        theme: input.theme,
        body: input.body,
        status: 'open',
        userId: MOCK_USER_ID,
        onWall: !!input.shareWall,
      });
      return created as PrayerRequest;
    }
    const res = await api.post<{
      request: BackendPrayerRequest;
      crisisFlagged?: boolean;
      crisisMessage?: string;
      crisisResources?: CrisisResource[];
    }>('/api/prayer-requests', {
      name: input.anonymous ? null : (input.name || null),
      category: input.theme,
      body: input.body.trim(),
    });
    const out = adaptFromBackend(res.request);
    if (res.crisisFlagged) {
      out.crisisFlagged = true;
      out.crisisMessage = res.crisisMessage;
      out.crisisResources = res.crisisResources;
    }
    return out;
  },

  async listMine(): Promise<PrayerRequest[]> {
    if (USE_MOCK) {
      const all = (await client.get('/api/prayer-requests')) as PrayerRequest[];
      return all.filter(isMine);
    }
    const res = await api.get<{ requests: BackendPrayerRequest[] }>('/api/prayer-requests/mine');
    return (res.requests || []).map(adaptFromBackend);
  },

  async get(id: string): Promise<PrayerRequest> {
    if (USE_MOCK) {
      const item = await client.get<PrayerRequest>(`/api/prayer-requests/${id}`);
      return item;
    }
    const res = await api.get<{ request: BackendPrayerRequest }>(`/api/prayer-requests/${id}`);
    return adaptFromBackend(res.request);
  },

  async updateStatus(id: string, input: UpdateStatusInput): Promise<PrayerRequest> {
    if (USE_MOCK) {
      const updated = await client.patch<PrayerRequest>(`/api/prayer-requests/${id}`, {
        status: input.status,
        answeredNote: input.answeredNote ?? null,
        answeredAt: input.status === 'answered' && !input.answeredNote ? new Date().toISOString() : undefined,
      });
      return updated;
    }
    const res = await api.patch<{ request: BackendPrayerRequest }>(`/api/prayer-requests/${id}`, {
      status: toBackendStatus(input.status),
      prayed_note: input.answeredNote,
    });
    return adaptFromBackend(res.request);
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      await client.del(`/api/prayer-requests/${id}`);
      return;
    }
    await api.del(`/api/prayer-requests/${id}`);
  },

  async setOnWall(id: string, onWall: boolean): Promise<PrayerRequest> {
    if (USE_MOCK) {
      const updated = await client.patch<PrayerRequest>(`/api/prayer-requests/${id}`, { onWall });
      return updated;
    }
    throw new Error('Sharing/unsharing from the wall is not yet backed by a real endpoint.');
  },
};
