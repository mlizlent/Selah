import { api } from '@/lib/api';
import { USE_MOCK } from './client';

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

const MOCK_SETTINGS_KEY = 'selah-mock:settings';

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

function loadMockSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(MOCK_SETTINGS_KEY);
    if (raw) {
      return toSettings(JSON.parse(raw) as RawSettings);
    }
  } catch {
    // ignore corrupted storage
  }
  return toSettings({});
}

function saveMockSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(MOCK_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function clearLocalUserData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('selah-mock:') || key.startsWith('selah-draft:'))) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export const settingsService = {
  async get(): Promise<UserSettings> {
    if (USE_MOCK) {
      return loadMockSettings();
    }
    const res = await api.get<{ settings: RawSettings }>('/api/settings');
    return toSettings(res.settings);
  },

  async patch(updates: Partial<UserSettings>): Promise<UserSettings> {
    if (USE_MOCK) {
      const current = loadMockSettings();
      const next = toSettings({
        ...current,
        ...updates,
        notifications: {
          ...current.notifications,
          ...(updates.notifications ?? {}),
        },
        privacy: {
          ...current.privacy,
          ...(updates.privacy ?? {}),
        },
      });
      saveMockSettings(next);
      return next;
    }
    const res = await api.patch<{ settings: RawSettings }>('/api/settings', updates);
    return toSettings(res.settings);
  },

  async exportData(): Promise<unknown> {
    if (USE_MOCK) {
      let journal: unknown[] = [];
      try {
        const raw = localStorage.getItem('selah-mock::api:journal');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) journal = parsed;
        }
      } catch {
        journal = [];
      }
      return {
        exportedAt: new Date().toISOString(),
        settings: loadMockSettings(),
        journal,
      };
    }
    return api.get('/api/settings/export');
  },

  async deleteAccount(): Promise<void> {
    if (USE_MOCK) {
      try {
        await api.del('/api/auth/account');
      } catch {
        // Offline mock mode may not have a running API server
      }
      clearLocalUserData();
      return;
    }
    await api.del('/api/auth/account');
    clearLocalUserData();
  },
};
