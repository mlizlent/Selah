import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mail,
  BookOpen,
  Download,
  Save,
  Trash2,
} from 'lucide-react';
import { settingsService, type UserSettings, BIBLE_VERSIONS } from '@/services/settings';
import ConfirmDialog from '@/components/ConfirmDialog';
import { api } from '@/lib/api';

export default function Settings() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<boolean>(false);
  const [deleteTyping, setDeleteTyping] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await settingsService.get();
      setSettings(s);
    } catch {
      setError(t('settings.loadError') || 'Unable to load settings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePatch = useCallback(async (updates: Partial<UserSettings>) => {
    setError(null);
    try {
      const updated = await settingsService.patch(updates);
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('settings.saveError') || 'Unable to save settings.');
    }
  }, [t]);

  const handleDeleteConfirm = async () => {
    setDeleteLoading(true);
    try {
      await settingsService.deleteAccount();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('settings.deleteError') || 'Unable to delete account.');
    } finally {
      setDeleteLoading(false);
      setDeleteConfirm(false);
      setDeleteTyping('');
    }
  };

  if (loading || !settings) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="flex justify-center py-20">
          <Save className="h-8 w-8 animate-spin text-primary-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="mb-10">
        <p className="eyebrow mb-3">{t('settings.badge') || 'Account'}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('settings.title') || 'Settings'}
        </h1>
        <p className="mt-2 text-d-body text-ink-500">
          {t('settings.subtitle') || 'Manage your account, preferences, and data.'}
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-d-body text-red-700">
          {error}
        </div>
      )}
      {saved && (
        <div className="mb-6 rounded-lg bg-primary-50 px-4 py-3 text-d-body text-primary-700">
          {t('settings.saved') || 'Saved.'}
        </div>
      )}

      {/* Account */}
      <section aria-labelledby="settings-account" className="mb-12">
        <h2 id="settings-account" className="font-display text-d-title font-semibold text-ink-800 mb-6">
          {t('settings.account') || 'Account'}
        </h2>
        <div className="card p-6 sm:p-8 space-y-6">
          <div>
            <label className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.displayName') || 'Display name'}
            </label>
            <input
              value={settings.displayName || ''}
              onChange={(e) =>
                handlePatch({ displayName: e.target.value || null })
              }
              placeholder={t('settings.displayNamePlaceholder') || 'Your display name'}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.email') || 'Email'}
            </label>
            <input
              type="email"
              value={settings.email || ''}
              readOnly
              placeholder="you@example.com"
              className="input-field bg-parchment-100/50 text-ink-500"
            />
            <p className="mt-1 text-d-label text-ink-400">
              {t('settings.emailReadOnly') || 'Email cannot be changed here.'}
            </p>
          </div>
          <div>
            <label className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.changePassword') || 'Change password'}
            </label>
            <p className="text-d-body text-ink-500">
              {t('settings.changePasswordDesc') || 'Contact an administrator to reset your password.'}
            </p>
          </div>
        </div>
      </section>

      {/* Bible version */}
      <section aria-labelledby="settings-bible" className="mb-12">
        <h2 id="settings-bible" className="font-display text-d-title font-semibold text-ink-800 mb-6">
          {t('settings.bibleVersion') || 'Bible version'}
        </h2>
        <div className="card p-6 sm:p-8 space-y-4">
          <p className="text-d-body text-ink-500">
            {t('settings.bibleVersionDesc') || 'Scripture is shown in your chosen translation across Selah.'}
          </p>
          <div className="space-y-3">
            {BIBLE_VERSIONS.map((v) => (
              <label
                key={v.value}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                  v.disabled
                    ? 'border-parchment-200 bg-parchment-50 text-ink-400 cursor-not-allowed'
                    : settings.bibleVersion === v.value
                      ? 'border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40 cursor-pointer'
                      : 'border-parchment-200 bg-parchment-50 text-ink-700 hover:border-primary-200 cursor-pointer'
                }`}
                onClick={() => {
                  if (!v.disabled) {
                    void handlePatch({ bibleVersion: v.value });
                  }
                }}
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span className="text-d-body font-medium">{v.label}</span>
                </div>
                <div className="flex items-center gap-2 text-d-label">
                  {v.note && <span className="text-ink-400">{v.note}</span>}
                  {settings.bibleVersion === v.value && <span className="text-primary-600 font-medium">{t('settings.active')}</span>}
                </div>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section aria-labelledby="settings-notifications" className="mb-12">
        <h2 id="settings-notifications" className="font-display text-d-title font-semibold text-ink-800 mb-6">
          {t('settings.notifications') || 'Notifications'}
        </h2>
        <div className="card p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-d-body font-semibold text-ink-800">
                {t('settings.masterNotifications') || 'Notifications'}
              </h3>
              <p className="text-d-label text-ink-500">
                {t('settings.masterNotificationsDesc') || 'Turn everything off at once.'}
              </p>
            </div>
            <button
              role="switch"
              aria-checked={settings.notifications.masterOn}
              onClick={() => handlePatch({ notifications: { ...settings.notifications, masterOn: !settings.notifications.masterOn } })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-1 transition-colors ${
                settings.notifications.masterOn ? 'bg-primary-600' : 'bg-parchment-300'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.notifications.masterOn ? 'translate-x-6' : 'translate-x-1'
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {!settings.notifications.masterOn && (
            <p className="text-d-label text-ink-400 italic">
              {t('settings.notificationsOff') || 'All notifications are off.'}
            </p>
          )}

          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer ${
              !settings.notifications.masterOn ? 'opacity-50' : ''
            }">
              <div>
                <h3 className="text-d-body font-medium text-ink-800">
                  {t('settings.dailyDevotion') || 'Daily devotion'}
                </h3>
                <p className="text-d-label text-ink-500">
                  {t('settings.dailyDevotionDesc') || 'A short devotional each morning.'}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={settings.notifications.dailyDevotion}
                disabled={!settings.notifications.masterOn}
                onClick={() =>
                  handlePatch({
                    notifications: { ...settings.notifications, dailyDevotion: !settings.notifications.dailyDevotion },
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-1 transition-colors ${
                  settings.notifications.dailyDevotion ? 'bg-primary-600' : 'bg-parchment-300'
                } ${!settings.notifications.masterOn ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    settings.notifications.dailyDevotion ? 'translate-x-6' : 'translate-x-1'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </label>

            {settings.notifications.dailyDevotion && (
              <div className="ml-10 space-y-2">
                <label className="block text-d-label font-medium text-ink-700 mb-1">
                  {t('settings.dailyTime') || 'Time'}
                </label>
                <input
                  type="time"
                  value={settings.notifications.dailyTime}
                  onChange={(e) =>
                    handlePatch({
                      notifications: { ...settings.notifications, dailyTime: e.target.value },
                    })
                  }
                  disabled={!settings.notifications.masterOn}
                  className="input-field w-auto max-w-xs"
                />
                <p className="text-d-label text-ink-400">
                  {t('settings.dailyTimeZone') || 'Default: Africa/Nairobi'}
                </p>
              </div>
            )}

            <label className="flex items-center justify-between cursor-pointer ${
              !settings.notifications.masterOn ? 'opacity-50' : ''
            }">
              <div>
                <h3 className="text-d-body font-medium text-ink-800">
                  {t('settings.planReminders') || 'Plan reminders'}
                </h3>
                <p className="text-d-label text-ink-500">
                  {t('settings.planRemindersDesc') || 'Reminders for your reading plans.'}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={settings.notifications.planReminders}
                disabled={!settings.notifications.masterOn}
                onClick={() =>
                  handlePatch({
                    notifications: { ...settings.notifications, planReminders: !settings.notifications.planReminders },
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-1 transition-colors ${
                  settings.notifications.planReminders ? 'bg-primary-600' : 'bg-parchment-300'
                } ${!settings.notifications.masterOn ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    settings.notifications.planReminders ? 'translate-x-6' : 'translate-x-1'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </label>

            <label className="flex items-center justify-between cursor-pointer ${
              !settings.notifications.masterOn ? 'opacity-50' : ''
            }">
              <div>
                <h3 className="text-d-body font-medium text-ink-800">
                  {t('settings.followUpCheckins') || 'Follow-up check-ins'}
                </h3>
                <p className="text-d-label text-ink-500">
                  {t('settings.followUpCheckinsDesc') || 'Gentle check-ins on your prayer requests.'}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={settings.notifications.followUpCheckins}
                disabled={!settings.notifications.masterOn}
                onClick={() =>
                  handlePatch({
                    notifications: { ...settings.notifications, followUpCheckins: !settings.notifications.followUpCheckins },
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-1 transition-colors ${
                  settings.notifications.followUpCheckins ? 'bg-primary-600' : 'bg-parchment-300'
                } ${!settings.notifications.masterOn ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    settings.notifications.followUpCheckins ? 'translate-x-6' : 'translate-x-1'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </label>
          </div>

          <div className="border-t border-parchment-200 pt-6">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <h3 className="text-d-body font-medium text-ink-800">
                  {t('settings.email') || 'Email'}
                </h3>
                <p className="text-d-label text-ink-500">
                  {t('settings.emailDesc') || 'Email notifications (sent now).'}
                </p>
              </div>
              <span className="text-d-label text-ink-400">{t('settings.enabled') || 'Enabled'}</span>
            </label>

            <label className="flex items-center justify-between cursor-pointer opacity-50 cursor-not-allowed mt-4">
              <div>
                <h3 className="text-d-body font-medium text-ink-800">
                  {t('settings.webPush') || 'Web push'}
                </h3>
                <p className="text-d-label text-ink-500">
                  {t('settings.webPushDesc') || 'Coming soon.'}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={false}
                disabled
                className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed rounded-full p-1 bg-parchment-300"
              >
                <span className="block h-4 w-4 rounded-full bg-white translate-x-1" aria-hidden="true" />
              </button>
            </label>
          </div>
        </div>
      </section>

      {/* Privacy & data */}
      <section aria-labelledby="settings-privacy" className="mb-12">
        <h2 id="settings-privacy" className="font-display text-d-title font-semibold text-ink-800 mb-6">
          {t('settings.privacy') || 'Privacy & data'}
        </h2>
        <div className="card p-6 sm:p-8 space-y-6">
          <div>
            <label className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.defaultVisibility') || 'Default posting visibility'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handlePatch({ privacy: { ...settings.privacy, defaultVisibility: 'anonymous' } })}
                className={`rounded-xl border p-3 text-left transition-all ${
                  settings.privacy.defaultVisibility === 'anonymous'
                    ? 'border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40'
                    : 'border-parchment-200 bg-parchment-50 hover:border-primary-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary-600" />
                  <span className="text-d-body font-medium">{t('settings.anonymous') || 'Anonymous'}</span>
                </div>
                <p className="mt-1 text-[11px] text-ink-400">
                  {t('settings.anonymousDesc') || 'No name attached to posts.'}
                </p>
              </button>
              <button
                onClick={() => handlePatch({ privacy: { ...settings.privacy, defaultVisibility: 'named' } })}
                className={`rounded-xl border p-3 text-left transition-all ${
                  settings.privacy.defaultVisibility === 'named'
                    ? 'border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40'
                    : 'border-parchment-200 bg-parchment-50 hover:border-primary-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-primary-600" />
                  <span className="text-d-body font-medium">{t('settings.named') || 'With my name'}</span>
                </div>
                <p className="mt-1 text-[11px] text-ink-400">
                  {t('settings.namedDesc') || 'Display name shown on posts.'}
                </p>
              </button>
            </div>
          </div>

          <div className="border-t border-parchment-200 pt-6 space-y-4">
            <button
              onClick={() => {
                void api.get('/api/settings/export');
                setSaved(true);
                setTimeout(() => setSaved(false), 1500);
              }}
              className="flex items-center gap-2 w-full rounded-xl border border-parchment-200 bg-parchment-50 px-4 py-3 text-left text-d-body text-ink-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              {t('settings.exportData') || 'Export my data'}
            </button>

            <button
              onClick={() => setDeleteConfirm(true)}
              className="flex items-center gap-2 w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-d-body text-red-700 hover:bg-red-100 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              {t('settings.deleteAccount') || 'Delete my account and all my data'}
            </button>
          </div>
        </div>
      </section>

      {deleteConfirm && (
        <ConfirmDialog
          open
          title={t('settings.deleteAccountConfirmTitle') || 'Delete your account?'}
          message={t('settings.deleteAccountConfirmMsg') || 'This will permanently delete your account and all your data. This action cannot be undone.'}
          confirmLabel={t('settings.deleteAccountConfirm') || 'Delete everything'}
          cancelLabel={t('common.cancel') || 'Cancel'}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteConfirm(false)}
          danger
          customContent={
            <>
              <div className="mt-4">
                <label className="block text-d-label font-medium text-ink-700 mb-2">
                  {t('settings.typeConfirm') || 'Type "DELETE" to confirm:'}
                </label>
                <input
                  value={deleteTyping}
                  onChange={(e) => setDeleteTyping(e.target.value)}
                  placeholder="DELETE"
                  className="input-field w-full"
                  disabled={deleteLoading}
                />
              </div>
              {deleteTyping.toUpperCase() !== 'DELETE' && (
                <div className="mt-2 text-d-label text-red-600">
                  {t('settings.typeDelete') || 'Type DELETE to confirm.'}
                </div>
              )}
            </>
          }
        />
      )}
    </div>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`h-4 w-4 ${className || ''} fill="none" stroke="currentColor" stroke-width="2"`}
      viewBox="0 0 24 24"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}
