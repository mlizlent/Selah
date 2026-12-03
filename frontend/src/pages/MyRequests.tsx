import { useState, useEffect, useCallback } from 'react';
import { Loader2, Mail, CalendarHeart, Clock, CheckCircle2, Trash2, Quote, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { PrayerRequest, Appointment, Testimony } from '@/lib/supabase';
import ConfirmDialog from '@/components/ConfirmDialog';

const STATUS_META: Record<string, { label: string; icon: typeof Clock; color: string; bg: string }> = {
  pending: { label: 'Pending', icon: Clock, color: 'text-ink-500', bg: 'bg-parchment-100' },
  praying: { label: 'Being prayed over', icon: Clock, color: 'text-gold-600', bg: 'bg-gold-500/10' },
  prayed: { label: 'Prayed for', icon: CheckCircle2, color: 'text-primary-600', bg: 'bg-primary-50' },
  scheduled: { label: 'Scheduled', icon: CalendarHeart, color: 'text-gold-600', bg: 'bg-gold-500/10' },
  completed: { label: 'Completed', icon: CheckCircle2, color: 'text-primary-600', bg: 'bg-primary-50' },
};

const TESTIMONY_STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pending Review', color: 'text-amber-700', bg: 'bg-amber-100' },
  approved: { label: 'Published', color: 'text-emerald-700', bg: 'bg-emerald-100' },
  rejected: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-100' },
  removed: { label: 'Removed', color: 'text-ink-500', bg: 'bg-parchment-200' },
};

type TabId = 'prayer' | 'testimony' | 'appointment';

const TABS: { id: TabId; labelKey: string }[] = [
  { id: 'prayer', labelKey: 'myRequests.prayerRequests' },
  { id: 'testimony', labelKey: 'myRequests.testimonies' },
  { id: 'appointment', labelKey: 'myRequests.appointments' },
];

export default function MyRequests() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('prayer');
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'prayer' | 'testimony'; id: string; title?: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [reqRes, apptRes, testRes] = await Promise.all([
        api.get<{ requests: PrayerRequest[] }>('/api/prayer-requests/mine'),
        api.get<{ appointments: Appointment[] }>('/api/appointments/mine'),
        api.get<{ testimonies: Testimony[] }>('/api/testimonies/mine'),
      ]);
      setRequests(reqRes.requests || []);
      setAppointments(apptRes.appointments || []);
      setTestimonies(testRes.testimonies || []);
    } catch {
      setRequests([]);
      setAppointments([]);
      setTestimonies([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [user, load]);

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(deleteConfirm.id);
    try {
      if (deleteConfirm.type === 'prayer') {
        await api.del(`/api/prayer-requests/${deleteConfirm.id}`);
      } else {
        await api.del(`/api/testimonies/${deleteConfirm.id}`);
      }
      load();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Failed to delete');
    }
    setDeleting(null);
    setDeleteConfirm(null);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="card flex flex-col items-center gap-3 p-16 text-center">
          <h3 className="font-display text-d-title font-medium text-ink-700">{t('myRequests.signInRequired') || 'Sign in required'}</h3>
          <p className="max-w-sm text-d-body text-ink-500">{t('myRequests.signInDesc') || 'Please sign in to view your requests.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="mb-10 text-center">
        <p className="eyebrow mb-2">{t('myRequests.badge') || 'Your journey'}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-headline">{t('myRequests.title') || 'My Requests'}</h1>
        <p className="mt-2 text-d-body text-ink-500">{t('myRequests.subtitle') || 'Track your prayer requests, appointments, and testimonies.'}</p>
      </div>

      <nav role="tablist" aria-label={t('myRequests.tabs')} className="flex flex-wrap gap-2 rounded-[24px] border border-[rgba(30,27,38,0.12)] bg-[rgba(255,255,255,0.05)] p-[4px] mb-10">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            id={`tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-[20px] h-11 px-5 font-bold text-[14px] transition-colors ${
              activeTab === tab.id
                ? 'bg-[rgb(var(--primary-600))] text-white shadow-[0_0_20px_rgba(138,99,240,0.35)]'
                : 'bg-transparent text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-800))] hover:bg-[rgba(30,27,38,0.06)]'
            }`}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary-400" />
        </div>
      ) : (
        <div className="space-y-8">
          {activeTab === 'prayer' && (
            <section aria-labelledby="tab-prayer">
              <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4 flex items-center gap-2">
                <Quote className="h-5 w-5 text-primary-600" strokeWidth={1.5} />
                {t('myRequests.prayerRequests') || 'Prayer Requests'}
              </h2>
              {requests.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-d-body text-ink-500">{t('myRequests.noPrayers') || 'No prayer requests yet.'}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((r) => {
                    const meta = STATUS_META[r.status] || STATUS_META.pending;
                    return (
                      <div key={r.id} className="card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full ${meta.bg} px-2.5 py-1 text-d-label font-medium ${meta.color}`}>
                              <meta.icon className="h-3 w-3" strokeWidth={2} />
                              {meta.label}
                            </span>
                            <span className="rounded-full bg-parchment-100 px-2.5 py-1 text-d-label text-ink-600">{r.category}</span>
                            {r.crisisFlagged && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-2 py-1 text-d-label font-medium">
                                <AlertTriangle className="h-3 w-3" />
                                Crisis Flagged
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => setDeleteConfirm({ type: 'prayer', id: r.id })}
                            disabled={deleting === r.id}
                            className="p-2 rounded-lg text-ink-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
                            title={t('myRequests.deletePrayer') || 'Delete prayer request'}
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                        <p className="mt-3 text-d-body leading-relaxed text-ink-700">{r.body}</p>
                        {r.prayed_note && (
                          <div className="mt-3 verse-card">
                            <p className="eyebrow text-gold-600">{t('myRequests.noteForYou') || 'A note for you'}</p>
                            <p className="mt-1 font-display text-d-body italic text-ink-700">"{r.prayed_note}"</p>
                          </div>
                        )}
                        <p className="mt-3 text-d-label text-ink-400">
                          {new Date(r.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'testimony' && (
            <section aria-labelledby="tab-testimony">
              <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4 flex items-center gap-2">
                <Quote className="h-5 w-5 text-primary-600" strokeWidth={1.5} />
                {t('myRequests.testimonies') || 'Testimonies'}
              </h2>
              {testimonies.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-d-body text-ink-500">{t('myRequests.noTestimonies') || 'No testimonies yet.'}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {testimonies.map((testimony) => {
                    const meta = TESTIMONY_STATUS_LABELS[testimony.status] || TESTIMONY_STATUS_LABELS.pending;
                    return (
                      <div key={testimony.id} className="card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full ${meta.bg} px-2.5 py-1 text-d-label font-medium ${meta.color}`}>
                              {meta.label}
                            </span>
                            {testimony.crisis_flagged && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-2 py-1 text-d-label font-medium">
                                <AlertTriangle className="h-3 w-3" />
                                Crisis Flagged
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => setDeleteConfirm({ type: 'testimony', id: testimony.id, title: testimony.title })}
                            disabled={deleting === testimony.id}
                            className="p-2 rounded-lg text-ink-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
                            title={t('myRequests.deleteTestimony') || 'Delete testimony'}
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                        <h3 className="mt-3 font-display text-d-body font-semibold text-ink-800">{testimony.title}</h3>
                        <p className="mt-2 text-d-body leading-relaxed text-ink-700">{testimony.body}</p>
                        <p className="mt-3 text-d-label text-ink-400">
                          {new Date(testimony.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'appointment' && (
            <section aria-labelledby="tab-appointment">
              <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4 flex items-center gap-2">
                <CalendarHeart className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                {t('myRequests.appointments') || 'Appointments'}
              </h2>
              {appointments.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-d-body text-ink-500">{t('myRequests.noAppointments') || 'No appointments yet.'}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments.map((a) => {
                    const meta = STATUS_META[a.status] || STATUS_META.pending;
                    return (
                      <div key={a.id} className="card p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full ${meta.bg} px-2.5 py-1 text-d-label font-medium ${meta.color}`}>
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-3 text-d-body leading-relaxed text-ink-700">{a.reason}</p>
                        <div className="mt-3 flex items-center gap-2 rounded-lg bg-parchment-100 px-3 py-2 text-d-body text-ink-700">
                          <Mail className="h-4 w-4 text-primary-600" />
                          <span className="font-medium">{a.contact}</span>
                        </div>
                        <p className="mt-3 text-d-label text-ink-400">
                          {new Date(a.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {deleteConfirm && (
        <ConfirmDialog
          open={true}
          title={deleteConfirm.type === 'prayer' 
            ? (t('myRequests.confirmDeletePrayer') || 'Delete prayer request?')
            : (t('myRequests.confirmDeleteTestimony') || 'Delete testimony?')}
          message={deleteConfirm.type === 'prayer'
            ? (t('myRequests.deletePrayerMsg') || 'This will permanently delete your prayer request. This action cannot be undone.')
            : (t('myRequests.deleteTestimonyMsg') || `This will permanently delete your testimony "${deleteConfirm.title}". This action cannot be undone.`)}
          confirmLabel={t('common.delete') || 'Delete'}
          cancelLabel={t('common.cancel') || 'Cancel'}
          onConfirm={handleDelete}
          onCancel={() => setDeleteConfirm(null)}
          danger
        />
      )}
    </div>
  );
}
