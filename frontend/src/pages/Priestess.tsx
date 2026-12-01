import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  HandHeart,
  CheckCircle2,
  Loader2,
  Mail,
  CalendarHeart,
  BookOpen,
  Check,
  X,
  RefreshCw,
  Inbox,
  Calendar,
  Sparkles,
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  Eye,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { PRAYER_CATEGORIES } from '@/lib/supabase';
import type { PrayerRequest, Testimony, Appointment, PrayerStatus, PrayerCategory, PriestessPost } from '@/lib/supabase';
import ConfirmDialog from '@/components/ConfirmDialog';
import { CardSkeleton } from '@/components/Skeletons';
import { api } from '@/lib/api';

type Tab = 'prayer' | 'appointments' | 'testimonies' | 'moderation' | 'posts';

export default function Priestess() {
  const [tab, setTab] = useState<Tab>('prayer');
  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [moderationQueue, setModerationQueue] = useState<Testimony[]>([]);
  const [posts, setPosts] = useState<PriestessPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [moderationLoading, setModerationLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{
        prayerRequests: PrayerRequest[];
        appointments: Appointment[];
        testimonies: Testimony[];
        posts: PriestessPost[];
      }>('/api/admin/dashboard');
      setRequests(data.prayerRequests || []);
      setAppointments(data.appointments || []);
      setTestimonies(data.testimonies || []);
      setPosts(data.posts || []);
    } catch {
      // keep existing state on failure
    }
    setLoading(false);
  }, []);

  const loadModerationQueue = useCallback(async () => {
    setModerationLoading(true);
    try {
      const data = await api.get<{ queue: Testimony[] }>('/api/admin/testimonies/queue');
      setModerationQueue(data.queue || []);
    } catch {
      setModerationQueue([]);
    }
    setModerationLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab === 'moderation') {
      loadModerationQueue();
    }
  }, [tab, loadModerationQueue]);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const pendingAppts = appointments.filter((a) => a.status === 'pending').length;
  const pendingTestimonies = testimonies.filter((t) => t.status === 'pending' || t.crisis_flagged).length;
  const moderationCount = moderationQueue.length;

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8 pb-24">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Spiritual care</p>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-headline">Priestess Dashboard</h1>
          <p className="mt-1 text-d-body text-ink-500">Tend the queue. Pray. Respond. Approve.</p>
        </div>
        <button onClick={tab === 'moderation' ? loadModerationQueue : load} className="btn-ghost py-2.5">
          <RefreshCw className={`h-4 w-4 ${loading || moderationLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* tabs */}
      <div className="mb-8 flex gap-1 rounded-full border border-parchment-200 bg-parchment-50/60 p-1">
        <TabButton active={tab === 'prayer'} onClick={() => setTab('prayer')} icon={Inbox} label="Prayer Queue" badge={pendingCount} />
        <TabButton active={tab === 'appointments'} onClick={() => setTab('appointments')} icon={CalendarHeart} label="Appointments" badge={pendingAppts} />
        <TabButton active={tab === 'testimonies'} onClick={() => setTab('testimonies')} icon={BookOpen} label="Testimonies" badge={pendingTestimonies} />
        <TabButton active={tab === 'moderation'} onClick={() => setTab('moderation')} icon={Shield} label="Moderation" badge={moderationCount} />
        <TabButton active={tab === 'posts'} onClick={() => setTab('posts')} icon={Megaphone} label="Posts" badge={posts.length} />
      </div>

      {loading && tab !== 'moderation' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : tab === 'prayer' ? (
        <PrayerQueue requests={requests} onUpdate={load} />
      ) : tab === 'appointments' ? (
        <AppointmentList appointments={appointments} onUpdate={load} />
      ) : tab === 'testimonies' ? (
        <TestimonyReview testimonies={testimonies} onUpdate={load} />
      ) : tab === 'moderation' ? (
        <ModerationQueue queue={moderationQueue} loading={moderationLoading} onUpdate={loadModerationQueue} />
      ) : (
        <PriestessPosts posts={posts} onUpdate={load} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  badge: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-d-body font-medium transition-all ${
        active ? 'bg-lavender-600 text-parchment-50 shadow-sm' : 'text-ink-500 hover:text-lavender-600'
      }`}
    >
      <Icon className="h-4 w-4" strokeWidth={1.5} />
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{label.split(' ')[0]}</span>
      {badge > 0 && (
        <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-d-label font-semibold ${
          active ? 'bg-parchment-50/25 text-parchment-50' : 'bg-gold-500 text-ink-900'
        }`}>
          {badge}
        </span>
      )}
    </button>
  );
}

const STATUS_META: Record<PrayerStatus, { label: string; icon: LucideIcon; color: string; bg: string }> = {
  pending: { label: 'Pending', icon: Clock, color: 'text-ink-500', bg: 'bg-parchment-100' },
  praying: { label: 'Praying', icon: HandHeart, color: 'text-gold-600', bg: 'bg-gold-500/10' },
  prayed: { label: 'Prayed', icon: CheckCircle2, color: 'text-lavender-600', bg: 'bg-lavender-50' },
};

const CAT_LABEL = (c: PrayerCategory) => PRAYER_CATEGORIES.find((x) => x.value === c)?.label ?? c;

function PrayerQueue({ requests, onUpdate }: { requests: PrayerRequest[]; onUpdate: () => void }) {
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [clearMessage, setClearMessage] = useState<string | null>(null);

  const updateStatus = async (id: string, status: PrayerStatus, prayedNote?: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/prayer-requests/${id}`, { status, prayed_note: prayedNote });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const handleClearAll = async () => {
    setClearBusy(true);
    setClearMessage(null);
    try {
      await api.post('/api/admin/clear-prayer-requests');
      setClearMessage('Prayer queue cleared.');
      onUpdate();
    } catch {
      setClearMessage('Failed to clear prayer queue.');
    }
    setClearBusy(false);
  };

  if (requests.length === 0) {
    return <EmptyState icon={Inbox} title="The queue is quiet" desc="No prayer requests yet. When someone sends one, it will appear here." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-d-title font-semibold text-ink-800">Prayer Queue ({requests.length})</h3>
        <button
          onClick={() => setShowClearConfirm(true)}
          disabled={clearBusy}
          className="btn-ghost py-2 text-d-label text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>
      {requests.map((r) => {
        const meta = STATUS_META[r.status];
        return (
          <div key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full ${meta.bg} px-2.5 py-1 text-d-label font-medium ${meta.color}`}>
                    <meta.icon className="h-3 w-3" strokeWidth={2} />
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-parchment-100 px-2.5 py-1 text-d-label text-ink-600">{CAT_LABEL(r.category)}</span>
                  <span className="text-d-label text-ink-400">
                    {r.name ? `from ${r.name}` : 'anonymous'} · {new Date(r.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </span>
                </div>
                <p className="mt-3 text-d-body leading-relaxed text-ink-700">{r.body}</p>
                {r.prayed_note && (
                  <div className="mt-3 verse-card">
                    <p className="eyebrow text-gold-600">Your note</p>
                    <p className="mt-1 font-display text-d-body italic text-ink-700">"{r.prayed_note}"</p>
                  </div>
                )}
              </div>
            </div>

            {r.status !== 'prayed' && (
              <div className="mt-4 border-t border-parchment-200 pt-4">
                <input
                  value={note[r.id] ?? ''}
                  onChange={(e) => setNote((n) => ({ ...n, [r.id]: e.target.value }))}
                  placeholder="A short note for the seeker (optional)..."
                  className="input-field py-2 text-d-body"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.status === 'pending' && (
                    <button
                      onClick={() => updateStatus(r.id, 'praying')}
                      disabled={busy === r.id}
                      className="btn-ghost py-2 text-d-label"
                    >
                      {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HandHeart className="h-3.5 w-3.5" />}
                      Mark as praying
                    </button>
                  )}
                  <button
                    onClick={() => updateStatus(r.id, 'prayed', note[r.id]?.trim() || undefined)}
                    disabled={busy === r.id}
                    className="btn-primary py-2 text-d-label"
                  >
                    {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Mark as prayed
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <ConfirmDialog
        open={showClearConfirm}
        title="Clear prayer queue?"
        message="This will permanently delete all prayer requests. This action cannot be undone."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={() => { setShowClearConfirm(false); handleClearAll(); }}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />
      {clearMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-parchment-200 bg-parchment-50 px-5 py-3 text-d-body shadow-lg">
          {clearMessage}
        </div>
      )}
    </div>
  );
}

function AppointmentList({ appointments, onUpdate }: { appointments: Appointment[]; onUpdate: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [clearMessage, setClearMessage] = useState<string | null>(null);

  const updateStatus = async (id: string, status: 'scheduled' | 'completed') => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/appointments/${id}`, { status });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const handleClearAll = async () => {
    setClearBusy(true);
    setClearMessage(null);
    try {
      await api.post('/api/admin/clear-appointments');
      setClearMessage('Appointments cleared.');
      onUpdate();
    } catch {
      setClearMessage('Failed to clear appointments.');
    }
    setClearBusy(false);
  };

  if (appointments.length === 0) {
    return <EmptyState icon={Calendar} title="No appointment requests" desc="When someone asks to book time with you, it will appear here." />;
  }

  const APPT_META: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'Pending', color: 'text-ink-500', bg: 'bg-parchment-100' },
    scheduled: { label: 'Scheduled', color: 'text-gold-600', bg: 'bg-gold-500/10' },
    completed: { label: 'Completed', color: 'text-lavender-600', bg: 'bg-lavender-50' },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-d-title font-semibold text-ink-800">Appointments ({appointments.length})</h3>
        <button
          onClick={() => setShowClearConfirm(true)}
          disabled={clearBusy}
          className="btn-ghost py-2 text-d-label text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>
      {appointments.map((a) => {
        const meta = APPT_META[a.status];
        return (
          <div key={a.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full ${meta.bg} px-2.5 py-1 text-d-label font-medium ${meta.color}`}>
                {meta.label}
              </span>
              <span className="text-d-label text-ink-400">
                {a.name ? a.name : 'anonymous'} · {new Date(a.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
              </span>
            </div>
            <p className="mt-3 text-d-body leading-relaxed text-ink-700">{a.reason}</p>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-parchment-100 px-3 py-2 text-d-body text-ink-700">
              <Mail className="h-4 w-4 text-lavender-600" />
              <span className="font-medium">{a.contact}</span>
            </div>
            {a.status !== 'completed' && (
              <div className="mt-3 flex flex-wrap gap-2">
                {a.status === 'pending' && (
                  <button onClick={() => updateStatus(a.id, 'scheduled')} disabled={busy === a.id} className="btn-ghost py-2 text-d-label">
                    {busy === a.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarHeart className="h-3.5 w-3.5" />}
                    Mark scheduled
                  </button>
                )}
                <button onClick={() => updateStatus(a.id, 'completed')} disabled={busy === a.id} className="btn-primary py-2 text-d-label">
                  {busy === a.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  Mark completed
                </button>
              </div>
            )}
          </div>
        );
      })}
      <ConfirmDialog
        open={showClearConfirm}
        title="Clear all appointments?"
        message="This will permanently delete all appointments. This action cannot be undone."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={() => { setShowClearConfirm(false); handleClearAll(); }}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />
      {clearMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-parchment-200 bg-parchment-50 px-5 py-3 text-d-body shadow-lg">
          {clearMessage}
        </div>
      )}
    </div>
  );
}

function TestimonyReview({ testimonies, onUpdate }: { testimonies: Testimony[]; onUpdate: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [clearMessage, setClearMessage] = useState<string | null>(null);

  const approve = async (id: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'approve' });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const reject = async (id: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'reject', reason: 'Rejected by moderator' });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const askReject = (id: string) => {
    setRejectTarget(id);
    setShowRejectConfirm(true);
  };

  const confirmReject = () => {
    if (rejectTarget) reject(rejectTarget);
    setShowRejectConfirm(false);
    setRejectTarget(null);
  };

  const handleClearAll = async () => {
    setClearBusy(true);
    setClearMessage(null);
    try {
      await api.post('/api/admin/clear-testimonies');
      setClearMessage('All testimonies cleared.');
      onUpdate();
    } catch {
      setClearMessage('Failed to clear testimonies.');
    }
    setClearBusy(false);
  };

  if (testimonies.length === 0) {
    return <EmptyState icon={BookOpen} title="No testimonies yet" desc="When someone shares their story, it will appear here for review." />;
  }

  const pending = testimonies.filter((t) => t.status === 'pending' || t.crisis_flagged);
  const approved = testimonies.filter((t) => t.status === 'approved');
  const rejected = testimonies.filter((t) => t.status === 'rejected' || t.status === 'removed');

  return (
    <div className="space-y-8">
      {pending.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-d-title font-semibold text-ink-800">
              <Sparkles className="h-4 w-4 text-gold-500" />
              Awaiting review ({pending.length})
            </h3>
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={clearBusy}
              className="btn-ghost py-2 text-d-label text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>
          <div className="space-y-4">
            {pending.map((t) => (
              <div key={t.id} className={`card p-5 ${t.crisis_flagged ? 'border-red-400/40' : 'border-gold-400/40'}`}>
                {t.crisis_flagged && (
                  <div className="mb-3 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                    <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    <span className="text-d-label font-medium text-red-800">Crisis Flagged — Priority Review</span>
                  </div>
                )}
                <h4 className="font-display text-d-body font-semibold text-ink-800">{t.title}</h4>
                <p className="mt-2 text-d-body leading-relaxed text-ink-600">{t.body}</p>
                <p className="mt-2 text-d-label text-ink-400">
                  {t.author_name || 'Anonymous'} · {new Date(t.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  {t.reports_count > 0 && <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded">{t.reports_count} reports</span>}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => approve(t.id)} disabled={busy === t.id} className="btn-primary py-2.5 text-d-label">
                    {busy === t.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    Approve
                  </button>
                  <button onClick={() => askReject(t.id)} disabled={busy === t.id} className="btn-ghost py-2.5 text-d-label">
                    {busy === t.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                    Reject
                  </button>
                  <button onClick={() => askReject(t.id)} disabled={busy === t.id} className="btn-ghost py-2.5 text-d-label text-red-600 hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {approved.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-d-title font-semibold text-ink-800">
              <CheckCircle2 className="h-4 w-4 text-lavender-500" />
              Published ({approved.length})
            </h3>
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={clearBusy}
              className="btn-ghost py-2 text-d-label text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>
          <div className="space-y-3">
            {approved.map((t) => (
              <div key={t.id} className="card p-4 opacity-75">
                <h4 className="font-display text-d-body font-semibold text-ink-700">{t.title}</h4>
                <p className="mt-1 text-d-label text-ink-400">
                  {t.author_name || 'Anonymous'} · {new Date(t.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {rejected.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-d-title font-semibold text-ink-800">
              <X className="h-4 w-4 text-red-500" />
              Rejected / Removed ({rejected.length})
            </h3>
          </div>
          <div className="space-y-3">
            {rejected.map((t) => (
              <div key={t.id} className="card p-4 opacity-50">
                <h4 className="font-display text-d-body font-semibold text-ink-600">{t.title}</h4>
                <p className="mt-1 text-d-label text-ink-400">
                  {t.author_name || 'Anonymous'} · {new Date(t.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  <span className={`ml-2 px-2 py-0.5 text-xs rounded ${
                    t.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-parchment-200 text-ink-500'
                  }`}>
                    {t.status}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showRejectConfirm}
        title="Reject testimony?"
        message="This will mark the testimony as rejected. The author will see this status."
        confirmLabel="Reject"
        cancelLabel="Cancel"
        onConfirm={confirmReject}
        onCancel={() => { setShowRejectConfirm(false); setRejectTarget(null); }}
        danger
      />

      <ConfirmDialog
        open={showClearConfirm}
        title="Clear all testimonies?"
        message="This will permanently delete all testimonies from the database. This action cannot be undone."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={() => { setShowClearConfirm(false); handleClearAll(); }}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />

      {clearMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-parchment-200 bg-parchment-50 px-5 py-3 text-d-body shadow-lg">
          {clearMessage}
        </div>
      )}
    </div>
  );
}

function ModerationQueue({ queue, loading, onUpdate }: { queue: Testimony[]; loading: boolean; onUpdate: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<{ id: string; reason: string } | null>(null);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);
  const [showDismissConfirm, setShowDismissConfirm] = useState(false);
  const [dismissTarget, setDismissTarget] = useState<string | null>(null);
  const [showAuthorInfo, setShowAuthorInfo] = useState<{ testimonyId: string; testimonyTitle: string } | null>(null);
  const [authorInfo, setAuthorInfo] = useState<{ author_name: string | null; user_id: string | null; email?: string; username?: string } | null>(null);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const crisisItems = queue.filter((t) => t.crisis_flagged);
  const reportedItems = queue.filter((t) => t.reports_count > 0 && !t.crisis_flagged);
  const pendingItems = queue.filter((t) => t.status === 'pending' && !t.crisis_flagged && t.reports_count === 0);

  const approve = async (id: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'approve' });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const reject = async (id: string, reason: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'reject', reason });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'remove', reason: 'Removed by moderator' });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const dismissReports = async (id: string) => {
    setBusy(id);
    try {
      await api.patch(`/api/admin/testimonies/${id}`, { action: 'dismiss_reports' });
      onUpdate();
    } finally {
      setBusy(null);
    }
  };

  const viewAuthor = async (testimonyId: string, testimonyTitle: string) => {
    try {
      const res = await api.get<{ author: { author_name: string | null; user_id: string | null; email?: string; username?: string } }>(`/api/admin/testimonies/${testimonyId}/author`);
      setAuthorInfo(res.author);
      setShowAuthorInfo({ testimonyId, testimonyTitle });
    } catch {
      // ignore
    }
  };

  const getStatusBadge = (t: Testimony) => {
    if (t.crisis_flagged) return { label: 'CRISIS', color: 'bg-red-100 text-red-700', icon: <AlertTriangle className="h-3 w-3" /> };
    if (t.reports_count > 0) return { label: `${t.reports_count} Reports`, color: 'bg-amber-100 text-amber-700', icon: <Shield className="h-3 w-3" /> };
    return { label: 'Pending', color: 'bg-blue-100 text-blue-700', icon: <Clock className="h-3 w-3" /> };
  };

  const renderQueueSection = (title: string, items: Testimony[], Icon: LucideIcon, iconColor: string) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-d-title font-semibold text-ink-800">
            <Icon className={`h-4 w-4 ${iconColor}`} />
            {title} ({items.length})
          </h3>
        </div>
        <div className="space-y-4">
          {items.map((t) => {
            const badge = getStatusBadge(t);
            return (
              <div key={t.id} className={`card p-5 ${t.crisis_flagged ? 'border-red-400/40' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full ${badge.color} px-2.5 py-1 text-d-label font-medium`}>
                        {badge.icon}
                        {badge.label}
                      </span>
                      <span className="text-d-label text-ink-400">
                        {new Date(t.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                      </span>
                    </div>
                    <h4 className="font-display text-d-body font-semibold text-ink-800">{t.title}</h4>
                    <p className="mt-2 text-d-body leading-relaxed text-ink-600 line-clamp-3">{t.body}</p>
                    <p className="mt-2 text-d-label text-ink-400">
                      {t.author_name || 'Anonymous'}
                      {t.user_id && <span className="ml-2 text-ink-500">· Authenticated user</span>}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <button onClick={() => approve(t.id)} disabled={busy === t.id} className="btn-primary py-2 text-d-label w-full">
                      {busy === t.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      Approve
                    </button>
                    <button onClick={() => { setRejectTarget({ id: t.id, reason: '' }); setShowRejectConfirm(true); }} disabled={busy === t.id} className="btn-ghost py-2 text-d-label w-full">
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button onClick={() => { setRemoveTarget(t.id); setShowRemoveConfirm(true); }} disabled={busy === t.id} className="btn-ghost py-2 text-d-label text-red-600 hover:text-red-700 w-full">
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                    {t.reports_count > 0 && (
                      <button onClick={() => { setDismissTarget(t.id); setShowDismissConfirm(true); }} disabled={busy === t.id} className="btn-ghost py-2 text-d-label text-amber-600 hover:text-amber-700 w-full">
                        <Shield className="h-3.5 w-3.5" />
                        Dismiss Reports
                      </button>
                    )}
                    {t.crisis_flagged && t.user_id && (
                      <button onClick={() => viewAuthor(t.id, t.title)} className="btn-ghost py-2 text-d-label text-lavender-600 hover:text-lavender-700 w-full">
                        <Eye className="h-3.5 w-3.5" />
                        View Author (Crisis)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (queue.length === 0) {
    return <EmptyState icon={Shield} title="Moderation queue is empty" desc="All testimonies are up to date. No pending, reported, or crisis-flagged items." />;
  }

  return (
    <div className="space-y-4">
      <div className="mb-6 p-4 bg-parchment-50 rounded-xl border border-parchment-200">
        <h3 className="font-display text-d-title font-semibold text-ink-800 flex items-center gap-2">
          <Shield className="h-5 w-5 text-lavender-600" />
          Moderation Queue
        </h3>
        <p className="mt-1 text-d-body text-ink-500">
          Crisis-flagged items appear first, followed by reported items, then pending review.
          <br />
          <span className="text-amber-600 font-medium">For crisis-flagged items:</span> Consider reaching out if the author is identifiable and has consented to contact.
        </p>
      </div>

      {renderQueueSection('Crisis Flagged', crisisItems, AlertTriangle, 'text-red-500')}
      {renderQueueSection('Reported', reportedItems, Shield, 'text-amber-500')}
      {renderQueueSection('Pending Review', pendingItems, Clock, 'text-blue-500')}

      {/* Reject Confirm Dialog */}
      <ConfirmDialog
        open={showRejectConfirm}
        title="Reject testimony?"
        message="Enter a reason for rejection (will be visible to the author)."
        confirmLabel="Reject"
        cancelLabel="Cancel"
        onConfirm={() => { if (rejectTarget) reject(rejectTarget.id, rejectTarget.reason); setShowRejectConfirm(false); setRejectTarget(null); }}
        onCancel={() => { setShowRejectConfirm(false); setRejectTarget(null); }}
        danger
        customContent={
          <input
            value={rejectTarget?.reason || ''}
            onChange={(e) => setRejectTarget({ ...rejectTarget!, reason: e.target.value })}
            placeholder="Reason for rejection..."
            className="input-field py-2 text-d-body"
            maxLength={1000}
            autoFocus
          />
        }
      />

      {/* Remove Confirm Dialog */}
      <ConfirmDialog
        open={showRemoveConfirm}
        title="Remove testimony?"
        message="This will mark the testimony as removed. It will not be visible to anyone."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        onConfirm={() => { if (removeTarget) remove(removeTarget); setShowRemoveConfirm(false); setRemoveTarget(null); }}
        onCancel={() => { setShowRemoveConfirm(false); setRemoveTarget(null); }}
        danger
      />

      {/* Dismiss Reports Confirm Dialog */}
      <ConfirmDialog
        open={showDismissConfirm}
        title="Dismiss all reports?"
        message="This will dismiss all reports on this testimony and reset the report count."
        confirmLabel="Dismiss"
        cancelLabel="Cancel"
        onConfirm={() => { if (dismissTarget) dismissReports(dismissTarget); setShowDismissConfirm(false); setDismissTarget(null); }}
        onCancel={() => { setShowDismissConfirm(false); setDismissTarget(null); }}
      />

      {/* Author Info Modal (for crisis follow-up) */}
      {showAuthorInfo && authorInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm animate-fade-in">
          <div className="card w-full max-w-md p-6 animate-fade-up">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <h3 className="font-display text-d-title font-semibold text-ink-800">Author Information (Crisis)</h3>
            </div>
            <div className="space-y-3 text-d-body text-ink-700">
              <p><span className="font-medium">Display Name:</span> {authorInfo.author_name || 'Anonymous'}</p>
              {authorInfo.user_id && (
                <>
                  <p><span className="font-medium">User ID:</span> {authorInfo.user_id}</p>
                  {authorInfo.email && <p><span className="font-medium">Email:</span> {authorInfo.email}</p>}
                  {authorInfo.username && <p><span className="font-medium">Username:</span> {authorInfo.username}</p>}
                </>
              )}
            </div>
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-d-label">
              This information is provided for crisis follow-up only. Access has been logged in the audit trail.
            </div>
            <button onClick={() => { setShowAuthorInfo(null); setAuthorInfo(null); }} className="btn-primary mt-4 w-full">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PriestessPosts({ posts, onUpdate }: { posts: PriestessPost[]; onUpdate: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editBusy, setEditBusy] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [clearMessage, setClearMessage] = useState<string | null>(null);

  const submitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.post('/api/posts', { title: title.trim(), message: body.trim() });
      setTitle('');
      setBody('');
      setMessage('Posted!');
      onUpdate();
    } catch {
      setMessage('Could not post right now.');
    }
    setBusy(false);
  };

  const startEdit = (post: PriestessPost) => {
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditBody(post.body);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditBody('');
  };

  const saveEdit = async (id: string) => {
    if (!editTitle.trim() || !editBody.trim()) return;
    setEditBusy(id);
    try {
      await api.put(`/api/posts/${id}`, { title: editTitle.trim(), message: editBody.trim() });
      setEditingId(null);
      onUpdate();
    } catch {
      // ignore
    }
    setEditBusy(null);
  };

  const deletePost = async (id: string) => {
    setDeleteBusy(id);
    try {
      await api.del(`/api/posts/${id}`);
      if (editingId === id) cancelEdit();
      onUpdate();
    } catch {
      // ignore
    }
    setDeleteBusy(null);
  };

  const askDelete = (id: string) => {
    setDeleteTarget(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (deleteTarget) deletePost(deleteTarget);
    setShowDeleteConfirm(false);
    setDeleteTarget(null);
  };

  const handleClearAll = async () => {
    setClearBusy(true);
    setClearMessage(null);
    try {
      await api.post('/api/admin/clear-posts');
      setClearMessage('All posts cleared.');
      onUpdate();
    } catch {
      setClearMessage('Failed to clear posts.');
    }
    setClearBusy(false);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submitPost} className="card space-y-4 p-6">
        <div>
          <p className="eyebrow text-lavender-600">Community updates</p>
          <h3 className="font-display text-d-title font-semibold text-ink-800">Create a post</h3>
          <p className="mt-1 text-d-body text-ink-500">Share something with the Selah community. It will appear on the "What's popping" page.</p>
        </div>
        <div>
          <label className="mb-2 block text-d-body font-medium text-ink-700">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What's on your heart?" className="input-field" />
        </div>
        <div>
          <label className="mb-2 block text-d-body font-medium text-ink-700">Message</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Write a message for the community..." className="input-field resize-none" />
        </div>
        {message && <p className="rounded-lg bg-lavender-50 px-4 py-3 text-d-body text-lavender-700">{message}</p>}
        <button type="submit" disabled={busy || !title.trim() || !body.trim()} className="btn-primary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Publish post
        </button>
      </form>

      {posts.length === 0 ? (
        <EmptyState icon={Megaphone} title="No posts yet" desc="Your first message will appear here once you publish it." />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-d-title font-semibold text-ink-800">Posts ({posts.length})</h3>
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={clearBusy}
              className="btn-ghost py-2 text-d-label text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>
          {posts.map((post) => (
            <div key={post.id} className="card p-5">
              {editingId === post.id ? (
                <div className="space-y-3">
                  <div>
                    <label className="mb-2 block text-d-body font-medium text-ink-700">Title</label>
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="mb-2 block text-d-body font-medium text-ink-700">Message</label>
                    <textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={4} className="input-field resize-none" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(post.id)} disabled={editBusy === post.id || !editTitle.trim() || !editBody.trim()} className="btn-primary py-2.5 text-d-label">
                      {editBusy === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      Save
                    </button>
                    <button onClick={cancelEdit} className="btn-ghost py-2.5 text-d-label">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-d-title font-semibold text-ink-800">{post.title}</h4>
                    <span className="text-d-label text-ink-400">
                      {new Date(post.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </span>
                  </div>
                  <p className="mt-3 text-d-body leading-relaxed text-ink-600">{post.body}</p>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => startEdit(post)} className="btn-ghost py-2.5 text-d-label">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button onClick={() => askDelete(post.id)} disabled={deleteBusy === post.id} className="btn-ghost py-2.5 text-d-label text-red-600 hover:text-red-700">
                      {deleteBusy === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete post?"
        message="This will permanently remove this post from the community feed."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => { setShowDeleteConfirm(false); setDeleteTarget(null); }}
        danger
      />

      <ConfirmDialog
        open={showClearConfirm}
        title="Clear all posts?"
        message="This will permanently delete all posts from the community feed. This action cannot be undone."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={() => { setShowClearConfirm(false); handleClearAll(); }}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />

      {clearMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-parchment-200 bg-parchment-50 px-5 py-3 text-d-body shadow-lg">
          {clearMessage}
        </div>
      )}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  desc,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-lavender-100 text-lavender-600">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </span>
      <h3 className="font-display text-d-title font-semibold text-ink-800">{title}</h3>
      <p className="max-w-xs text-d-body text-ink-500">{desc}</p>
    </div>
  );
}