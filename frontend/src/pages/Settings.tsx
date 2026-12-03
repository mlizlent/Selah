import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { settingsService, type UserSettings, BIBLE_VERSIONS } from '@/services/settings';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAuth } from '@/contexts/AuthContext';

interface ToggleSwitchProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

function ToggleSwitch({
  id,
  label,
  description,
  checked,
  disabled = false,
  onToggle,
}: ToggleSwitchProps) {
  return (
    <div className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-50' : ''}`}>
      <label htmlFor={id} className={disabled ? 'cursor-not-allowed' : 'cursor-pointer'}>
        <span className="block text-d-body font-medium text-ink-800">{label}</span>
        <span className="block text-d-label text-ink-500">{description}</span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
          checked ? 'bg-primary-600' : 'bg-parchment-300'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, username, signOut } = useAuth();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteTyping, setDeleteTyping] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  const showSavedNotice = useCallback(() => {
    setSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSaved(false);
      savedTimerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await settingsService.get();
      setSettings(s);
      setDisplayNameInput(s.displayName ?? username ?? '');
    } catch {
      setError(t('settings.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t, username]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePatch = useCallback(
    async (updates: Partial<UserSettings>) => {
      setError(null);
      try {
        const updated = await settingsService.patch(updates);
        setSettings(updated);
        showSavedNotice();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : t('settings.saveError'));
      }
    },
    [showSavedNotice, t],
  );

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    const trimmed = displayNameInput.trim();
    await handlePatch({ displayName: trimmed || null });
    setDisplayNameInput(trimmed);
    setSavingName(false);
  };

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const data = await settingsService.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `selah-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showSavedNotice();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('settings.exportError'));
    } finally {
      setExporting(false);
    }
  };

  const canConfirmDelete = deleteTyping.trim().toUpperCase() === 'DELETE';

  const handleDeleteConfirm = async () => {
    if (!canConfirmDelete) return;
    setDeleteLoading(true);
    setError(null);
    try {
      await settingsService.deleteAccount();
      await signOut();
      setDeleteConfirm(false);
      setDeleteTyping('');
      navigate('/', { replace: true });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('settings.deleteError'));
      setDeleteConfirm(false);
      setDeleteTyping('');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="flex justify-center py-20">
          <p className="text-d-body text-ink-500">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="card flex flex-col items-center gap-4 p-8 text-center sm:p-14">
          <p className="text-d-body text-ink-600">{error || t('settings.loadError')}</p>
          <button type="button" onClick={() => void load()} className="btn-primary">
            {t('prayerRoom.retry')}
          </button>
        </div>
      </div>
    );
  }

  const savedDisplayName = settings.displayName ?? '';
  const displayNameChanged = displayNameInput.trim() !== savedDisplayName;
  const effectiveEmail = settings.email || user?.email || '';

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="mb-10">
        <p className="eyebrow mb-3">{t('settings.badge')}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('settings.title')}
        </h1>
        <p className="mt-2 text-d-body text-ink-500">{t('settings.subtitle')}</p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-d-body text-red-700">
          {error}
        </div>
      )}
      {saved && (
        <div className="mb-6 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-d-body text-primary-700">
          {t('settings.saved')}
        </div>
      )}

      {/* Account */}
      <section aria-labelledby="settings-account" className="mb-12">
        <h2
          id="settings-account"
          className="mb-6 font-display text-d-title font-semibold text-ink-800"
        >
          {t('settings.account')}
        </h2>
        <div className="card space-y-6 p-6 sm:p-8">
          <form onSubmit={(e) => void handleSaveDisplayName(e)}>
            <label htmlFor="settings-display-name" className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.displayName')}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="settings-display-name"
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder={t('settings.displayNamePlaceholder')}
                className="input-field flex-1"
              />
              <button
                type="submit"
                disabled={savingName || !displayNameChanged}
                className="btn-primary shrink-0 px-5 py-3"
              >
                {savingName ? t('common.loading') : t('settings.saveName')}
              </button>
            </div>
          </form>

          <div>
            <label htmlFor="settings-email" className="mb-2 block text-d-body font-medium text-ink-700">
              {t('settings.email')}
            </label>
            <input
              id="settings-email"
              type="email"
              value={effectiveEmail}
              readOnly
              placeholder="you@example.com"
              className="input-field cursor-default bg-parchment-100/50 text-ink-500"
            />
            <p className="mt-1.5 text-d-label text-ink-400">{t('settings.emailReadOnly')}</p>
          </div>

          <div className="border-t border-parchment-200 pt-5">
            <h3 className="mb-1 text-d-body font-medium text-ink-700">{t('settings.changePassword')}</h3>
            <p className="text-d-label text-ink-500">{t('settings.changePasswordDesc')}</p>
          </div>
        </div>
      </section>

      {/* Bible version */}
      <section aria-labelledby="settings-bible" className="mb-12">
        <h2
          id="settings-bible"
          className="mb-6 font-display text-d-title font-semibold text-ink-800"
        >
          {t('settings.bibleVersion')}
        </h2>
        <div className="card space-y-4 p-6 sm:p-8">
          <p className="text-d-body text-ink-500">{t('settings.bibleVersionDesc')}</p>
          <div role="radiogroup" aria-labelledby="settings-bible" className="space-y-3">
            {BIBLE_VERSIONS.map((v) => {
              const selected = settings.bibleVersion === v.value;
              return (
                <button
                  key={v.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={v.disabled}
                  onClick={() => {
                    if (!v.disabled) {
                      void handlePatch({ bibleVersion: v.value });
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    v.disabled
                      ? 'cursor-not-allowed border-parchment-200 bg-parchment-50 text-ink-400'
                      : selected
                        ? 'cursor-pointer border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40'
                        : 'cursor-pointer border-parchment-200 bg-parchment-50 text-ink-700 hover:border-primary-200'
                  }`}
                >
                  <span className="text-d-body font-medium">{v.label}</span>
                  <div className="flex items-center gap-2 text-d-label">
                    {v.note && <span className="text-ink-400">{v.note}</span>}
                    {selected && (
                      <span className="rounded-full bg-primary-100 px-2.5 py-0.5 font-medium text-primary-700">
                        {t('settings.active')}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section aria-labelledby="settings-notifications" className="mb-12">
        <h2
          id="settings-notifications"
          className="mb-6 font-display text-d-title font-semibold text-ink-800"
        >
          {t('settings.notifications')}
        </h2>
        <div className="card space-y-6 p-6 sm:p-8">
          <ToggleSwitch
            id="switch-master-notifications"
            label={t('settings.masterNotifications')}
            description={t('settings.masterNotificationsDesc')}
            checked={settings.notifications.masterOn}
            onToggle={() =>
              void handlePatch({
                notifications: { ...settings.notifications, masterOn: !settings.notifications.masterOn },
              })
            }
          />

          {!settings.notifications.masterOn && (
            <p className="text-d-label italic text-ink-400">{t('settings.notificationsOff')}</p>
          )}

          <div className="space-y-5 border-t border-parchment-200 pt-5">
            <ToggleSwitch
              id="switch-daily-devotion"
              label={t('settings.dailyDevotion')}
              description={t('settings.dailyDevotionDesc')}
              checked={settings.notifications.dailyDevotion}
              disabled={!settings.notifications.masterOn}
              onToggle={() =>
                void handlePatch({
                  notifications: {
                    ...settings.notifications,
                    dailyDevotion: !settings.notifications.dailyDevotion,
                  },
                })
              }
            />

            {settings.notifications.dailyDevotion && (
              <div className="space-y-2 rounded-xl bg-parchment-100/60 p-4">
                <label htmlFor="settings-daily-time" className="block text-d-label font-medium text-ink-700">
                  {t('settings.dailyTime')}
                </label>
                <input
                  id="settings-daily-time"
                  type="time"
                  value={settings.notifications.dailyTime}
                  onChange={(e) =>
                    void handlePatch({
                      notifications: { ...settings.notifications, dailyTime: e.target.value },
                    })
                  }
                  disabled={!settings.notifications.masterOn}
                  className="input-field w-auto max-w-xs"
                />
                <p className="text-d-label text-ink-400">{t('settings.dailyTimeZone')}</p>
              </div>
            )}

            <ToggleSwitch
              id="switch-plan-reminders"
              label={t('settings.planReminders')}
              description={t('settings.planRemindersDesc')}
              checked={settings.notifications.planReminders}
              disabled={!settings.notifications.masterOn}
              onToggle={() =>
                void handlePatch({
                  notifications: {
                    ...settings.notifications,
                    planReminders: !settings.notifications.planReminders,
                  },
                })
              }
            />

            <ToggleSwitch
              id="switch-followup-checkins"
              label={t('settings.followUpCheckins')}
              description={t('settings.followUpCheckinsDesc')}
              checked={settings.notifications.followUpCheckins}
              disabled={!settings.notifications.masterOn}
              onToggle={() =>
                void handlePatch({
                  notifications: {
                    ...settings.notifications,
                    followUpCheckins: !settings.notifications.followUpCheckins,
                  },
                })
              }
            />
          </div>

          <div className="space-y-4 border-t border-parchment-200 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-d-body font-medium text-ink-800">{t('settings.email')}</span>
                <span className="block text-d-label text-ink-500">{t('settings.emailDesc')}</span>
              </div>
              <span className="rounded-full bg-primary-50 px-3 py-1 text-d-label font-medium text-primary-700">
                {t('settings.enabled')}
              </span>
            </div>

            <ToggleSwitch
              id="switch-web-push"
              label={t('settings.webPush')}
              description={t('settings.webPushDesc')}
              checked={false}
              disabled
              onToggle={() => {}}
            />
          </div>
        </div>
      </section>

      {/* Privacy & data */}
      <section aria-labelledby="settings-privacy" className="mb-12">
        <h2
          id="settings-privacy"
          className="mb-6 font-display text-d-title font-semibold text-ink-800"
        >
          {t('settings.privacy')}
        </h2>
        <div className="card space-y-6 p-6 sm:p-8">
          <div>
            <p id="settings-visibility-label" className="mb-3 block text-d-body font-medium text-ink-700">
              {t('settings.defaultVisibility')}
            </p>
            <div
              role="radiogroup"
              aria-labelledby="settings-visibility-label"
              className="grid gap-3 sm:grid-cols-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={settings.privacy.defaultVisibility === 'anonymous'}
                onClick={() =>
                  void handlePatch({ privacy: { ...settings.privacy, defaultVisibility: 'anonymous' } })
                }
                className={`rounded-xl border p-4 text-left transition-all ${
                  settings.privacy.defaultVisibility === 'anonymous'
                    ? 'border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40'
                    : 'border-parchment-200 bg-parchment-50 hover:border-primary-200'
                }`}
              >
                <span className="text-d-body font-medium">{t('settings.anonymous')}</span>
                <p className="mt-1 text-d-label text-ink-500">{t('settings.anonymousDesc')}</p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={settings.privacy.defaultVisibility === 'named'}
                onClick={() =>
                  void handlePatch({ privacy: { ...settings.privacy, defaultVisibility: 'named' } })
                }
                className={`rounded-xl border p-4 text-left transition-all ${
                  settings.privacy.defaultVisibility === 'named'
                    ? 'border-primary-500 bg-primary-50 text-ink-800 ring-2 ring-primary-300/40'
                    : 'border-parchment-200 bg-parchment-50 hover:border-primary-200'
                }`}
              >
                <span className="text-d-body font-medium">{t('settings.named')}</span>
                <p className="mt-1 text-d-label text-ink-500">{t('settings.namedDesc')}</p>
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-parchment-200 pt-6">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="w-full rounded-xl border border-parchment-200 bg-parchment-50 px-4 py-3 text-left text-d-body font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700 disabled:opacity-50"
            >
              {exporting ? t('common.loading') : t('settings.exportData')}
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteTyping('');
                setDeleteConfirm(true);
              }}
              className="w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-d-body font-medium text-red-700 transition-colors hover:bg-red-100"
            >
              {t('settings.deleteAccount')}
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteConfirm}
        title={t('settings.deleteAccountConfirmTitle')}
        message={t('settings.deleteAccountConfirmMsg')}
        confirmLabel={t('settings.deleteAccountConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => {
          setDeleteConfirm(false);
          setDeleteTyping('');
        }}
        danger
        confirmDisabled={deleteLoading || !canConfirmDelete}
        customContent={
          <div>
            <label htmlFor="delete-confirm-input" className="mb-2 block text-d-label font-medium text-ink-700">
              {t('settings.typeConfirm')}
            </label>
            <input
              id="delete-confirm-input"
              value={deleteTyping}
              onChange={(e) => setDeleteTyping(e.target.value)}
              placeholder="DELETE"
              className="input-field w-full"
              disabled={deleteLoading}
            />
            {!canConfirmDelete && (
              <p className="mt-2 text-d-label text-red-600">{t('settings.typeDelete')}</p>
            )}
          </div>
        }
      />
    </div>
  );
}
