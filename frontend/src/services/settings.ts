import { api } from '@/lib/api';
import { client, USE_MOCK } from './client';

export type BibleVersion = 'kjv' | 'web' | 'swahili' | 'nlt' | 'niv';

export interface SettingsNotifications {
  dailyDevotion: boolean;
  dailyTime: string; // HH:mm
  planReminders: boolean;
  followUpCheckins: boolean;
  masterOn: boolean;
}

export interface UserSettings {
  displayName: string | null;
  email: string | null;
  bibleVersion: BibleVersion;
  notifications: SettingsNotifications;
  privacy: {
    defaultVisibility: 'anonymous' | 'named';
  };
}

export const BIBLE_VERSIONS: { value: BibleVersion; label: string; disabled?: boolean; note?: string }[] = [
  { value: 'kjv', label: 'King James Version (KJV)' },
  { value: 'web', label: 'World English Bible (WEB)' },
  { value: 'swahili', label: 'Swahili (NT only)' },
  { value: 'nlt', label: 'New Living Translation (NLT)', disabled: true, note: 'Coming soon' },
  { value: 'niv', label: 'New International Version (NIV)', disabled: true, note: 'Coming soon' },
];

const MOCK_USER_ID = 'user_mock_1';

interface RawSettings {
  displayName?: string | null;
  email?: string | null;
  bibleVersion?: string | null;
  notifications?: {
    dailyDevotion?: boolean | null;
    dailyTime?: string | null;
    planReminders?: boolean | null;
    followUpCheckins?: boolean | null;
    masterOn?: boolean | null;
  } | null;
  privacy?: {
    defaultVisibility?: string | null;
  } | null;
}

function toSettings(raw: RawSettings): UserSettings {
  return {
    displayName: raw.displayName ?? null,
    email: raw.email ?? null,
    bibleVersion: (raw.bibleVersion || 'kjv') as BibleVersion,
    notifications: {
      dailyDevotion: raw.notifications?.dailyDevotion ?? false,
      dailyTime: raw.notifications?.dailyTime || '07:00',
      planReminders: raw.notifications?.planReminders ?? false,
      followUpCheckins: raw.notifications?.followUpCheckins ?? false,
      masterOn: raw.notifications?.masterOn ?? true,
    },
    privacy: {
      defaultVisibility: (raw.privacy?.defaultVisibility || 'anonymous') as 'anonymous' | 'named',
    },
  };
}

export const settingsService = {
  async get(): Promise<UserSettings> {
    if (USE_MOCK) {
      return toSettings((await client.get<RawSettings>(`/api/settings/${MOCK_USER_ID}`)));
    }
    const res = await api.get<{ settings: RawSettings }>('/api/settings');
    return toSettings(res.settings);
  },

  async patch(updates: Partial<UserSettings>): Promise<UserSettings> {
    if (USE_MOCK) {
      const updated = await client.patch<RawSettings>(`/api/settings/${MOCK_USER_ID}`, updates);
      return toSettings(updated);
    }
    const res = await api.patch<{ settings: RawSettings }>('/api/settings', updates);
    return toSettings(res.settings);
  },

  async deleteAccount(): Promise<void> {
    await api.del('/api/auth/account');
  },
};
