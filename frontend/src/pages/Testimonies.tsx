import { useState, useEffect } from 'react';
import {
  Quote,
  Plus,
  Loader2,
  CheckCircle2,
  Send,
  Sparkles,
  Heart,
  Flag,
  AlertCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import type { Testimony, CrisisResource, REPORT_REASONS } from '@/lib/supabase';

export default function Testimonies() {
  const { t } = useTranslation();
  const [testimonies, setTestimonies] = useState<Testimony[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showCrisis, setShowCrisis] = useState<{ message: string; resources: CrisisResource[] } | null>(null);
  const [showReport, setShowReport] = useState<{ testimonyId: string; testimonyTitle: string } | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ testimonies: Testimony[] }>('/api/testimonies');
      setTestimonies(res.testimonies || []);
    } catch {
      setTestimonies([]);
    }
    setLoading(false);
  };

  const handleReport = (testimonyId: string, testimonyTitle: string) => {
    setShowReport({ testimonyId, testimonyTitle });
  };

  const handleReportSubmit = async (reason: string, note: string) => {
    if (!showReport) return;
    try {
      await api.post(`/api/testimonies/${showReport.testimonyId}/report`, { reason, note });
      setShowReport(null);
      load();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Failed to submit report');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8 pb-24">
      <div className="mb-12 text-center">
        <p className="eyebrow mb-3">{t('testimonies.badge') || 'Stories of hope'}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">{t('testimonies.title') || 'Testimonies'}</h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-500">
          {t('testimonies.subtitle') || 'What happened after a prayer was answered. Read what others have shared and when the time is right, share your own.'}
        </p>
        <button onClick={() => setShowForm(true)} className="btn-primary mt-8">
          <Plus className="h-4 w-4" />
          {t('testimonies.cta') || 'Share your testimony'}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-lavender-400" />
        </div>
      ) : testimonies.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-16">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-lavender-100 text-lavender-500">
            <Quote className="h-6 w-6" strokeWidth={1.5} />
          </span>
          <h3 className="font-display text-d-title font-medium text-ink-700">{t('testimonies.emptyTitle') || 'No testimonies yet'}</h3>
          <p className="max-w-sm text-d-body text-ink-500">
            {t('testimonies.emptyBody') || 'Be the first to share what God has done. Your story could be exactly what someone else needs to read.'}
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {testimonies.map((t, i) => (
            <TestimonyCard key={t.id} testimony={t} index={i} onReport={handleReport} />
          ))}
        </div>
      )}

      {showForm && (
        <TestimonyForm
          onClose={() => setShowForm(false)}
          onSubmitted={(crisisData) => {
            setShowForm(false);
            if (crisisData) {
              setShowCrisis(crisisData);
            } else {
              load();
            }
          }}
        />
      )}

      {showCrisis && (
        <CrisisModal
          message={showCrisis.message}
          resources={showCrisis.resources}
          onClose={() => { setShowCrisis(null); load(); }}
        />
      )}

      {showReport && (
        <ReportModal
          testimonyTitle={showReport.testimonyTitle}
          onClose={() => setShowReport(null)}
          onSubmit={handleReportSubmit}
        />
      )}
    </div>
  );
}

const CARD_TINTS = ['bg-parchment-50', 'bg-lavender-50/60', 'bg-gold-500/5'];

function TestimonyCard({ testimony, index, onReport }: { testimony: Testimony; index: number; onReport: (id: string, title: string) => void }) {
  const tint = CARD_TINTS[index % CARD_TINTS.length];
  const statusLabel = testimony.status === 'approved' ? 'Published' : 
    testimony.status === 'pending' ? 'Pending Review' :
    testimony.status === 'rejected' ? 'Rejected' : 'Removed';

  return (
    <div className={`card ${tint} mb-6 break-inside-avoid p-6 transition-all duration-500 hover:shadow-md relative`}>
      <Quote className="mb-3 h-5 w-5 text-gold-500/60" strokeWidth={1} />
      <h3 className="font-display text-d-title font-semibold leading-snug text-ink-800">{testimony.title}</h3>
      <p className="mt-3 text-d-body leading-relaxed text-ink-600">{testimony.body}</p>
      <div className="mt-5 flex items-center justify-between border-t border-parchment-200 pt-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lavender-100 text-lavender-600">
            <Heart className="h-3 w-3" strokeWidth={1.5} />
          </span>
          <div>
            <p className="text-d-label font-medium text-ink-700">
              {testimony.author_name || 'Anonymous'}
            </p>
            <p className="text-[11px] text-ink-400">
              {new Date(testimony.created_at).toLocaleDateString(undefined, { dateStyle: 'long' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            testimony.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
            testimony.status === 'pending' ? 'bg-amber-100 text-amber-700' :
            testimony.status === 'rejected' ? 'bg-red-100 text-red-700' :
            'bg-parchment-200 text-ink-500'
          }`}>
            {statusLabel}
          </span>
          <button
            onClick={() => onReport(testimony.id, testimony.title)}
            className="p-2 rounded-lg text-ink-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            title="Report this testimony"
          >
            <Flag className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}

function TestimonyForm({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: (crisisData?: { message: string; resources: CrisisResource[] }) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<{ 
        testimony: Testimony; 
        crisisFlagged?: boolean; 
        crisisMessage?: string; 
        crisisResources?: CrisisResource[] 
      }>('/api/testimonies', {
        author_name: anonymous ? null : name.trim() || null,
        title: title.trim(),
        body: body.trim(),
        anonymous,
      });
      if (res.crisisFlagged && res.crisisMessage && res.crisisResources) {
        onSubmitted({ message: res.crisisMessage, resources: res.crisisResources });
      } else {
        setDone(true);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-lg p-6 animate-fade-up">
        {done ? (
          <div className="text-center py-4">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-lavender-100 text-lavender-600">
              <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
            </span>
            <h3 className="font-display text-d-title font-semibold text-ink-800">{t('testimonies.thankYou') || 'Thank you for sharing'}</h3>
            <p className="mt-2 text-d-body text-ink-500">
              {t('testimonies.received') || 'Your testimony has been received. A spiritual leader will review it before it appears publicly, to keep this space safe for everyone.'}
            </p>
            <button onClick={() => onSubmitted()} className="btn-primary mt-5 w-full">
              {t('common.close') || 'Close'}
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lavender-100 text-lavender-600">
                <Sparkles className="h-4 w-4" />
              </span>
              <h3 className="font-display text-d-title font-semibold text-ink-800">{t('testimonies.formTitle') || 'Share your testimony'}</h3>
            </div>

            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnonymous(true)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-d-label font-medium transition-all ${
                    anonymous ? 'border-lavender-500 bg-lavender-50' : 'border-parchment-200'
                  }`}
                >
                  {t('testimonies.anonymous') || 'Anonymous'}
                </button>
                <button
                  type="button"
                  onClick={() => setAnonymous(false)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-d-label font-medium transition-all ${
                    !anonymous ? 'border-lavender-500 bg-lavender-50' : 'border-parchment-200'
                  }`}
                >
                  {t('testimonies.withName') || 'With my name'}
                </button>
              </div>

              {!anonymous && (
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('testimonies.namePlaceholder') || 'Your name'}
                  className="input-field py-2 text-d-body"
                  maxLength={50}
                />
              )}

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('testimonies.titlePlaceholder') || 'A short title — what happened?'}
                className="input-field py-2 text-d-body"
                maxLength={200}
              />
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                placeholder={t('testimonies.bodyPlaceholder') || 'Share what God did, how the prayer was answered, what changed...'}
                className="input-field resize-none text-d-body"
                maxLength={10000}
              />

              {error && <p className="text-d-body text-red-600">{error}</p>}

              <div className="flex gap-2 pt-1">
                <button onClick={onClose} className="btn-ghost flex-1 py-2.5">
                  {t('common.cancel') || 'Cancel'}
                </button>
                <button
                  onClick={submit}
                  disabled={submitting || !title.trim() || !body.trim()}
                  className="btn-primary flex-1 py-2.5"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t('common.submit') || 'Submit'}
                </button>
              </div>
              <p className="text-center text-d-label text-ink-400">
                {t('testimonies.reviewNote') || 'Testimonies are reviewed before they appear publicly.'}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CrisisModal({ message, resources, onClose }: { message: string; resources: CrisisResource[]; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const isSw = i18n.language === 'sw';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-lg p-6 animate-fade-up">
        <div className="flex items-center gap-3 mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-800">{t('crisis.title') || 'Immediate Help Available'}</p>
            <p className="text-sm text-red-700">{message}</p>
          </div>
        </div>

        <div className="space-y-3 max-h-60 overflow-y-auto">
          {resources.map((r, i) => (
            <div key={i} className="p-4 bg-parchment-50 rounded-xl border border-parchment-100">
              <div className="flex items-start gap-3">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  r.type === 'emergency' ? 'bg-red-100 text-red-700' :
                  r.type === 'hotline' ? 'bg-blue-100 text-blue-700' :
                  r.type === 'text' ? 'bg-green-100 text-green-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {r.type}
                </span>
                <div className="flex-1">
                  <p className="font-medium text-ink-800">{isSw && r.description_sw ? r.description_sw : r.description}</p>
                  <p className="mt-1 text-d-body text-ink-600">
                    <span className="font-medium">{r.name}</span> — {r.contact}
                    {r.hours && <span className="ml-2 text-ink-400">({r.hours})</span>}
                  </p>
                  {r.languages.length > 0 && (
                    <p className="mt-1 text-xs text-ink-400">
                      {t('crisis.languages') || 'Languages'}: {r.languages.join(', ')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <button onClick={onClose} className="btn-primary mt-5 w-full">
          {t('common.close') || 'Close'}
        </button>
      </div>
    </div>
  );
}

function ReportModal({ testimonyTitle, onClose, onSubmit }: { 
  testimonyTitle: string; 
  onClose: () => void; 
  onSubmit: (reason: string, note: string) => void; 
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<typeof REPORT_REASONS[number]['value']>('inappropriate');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-lg p-6 animate-fade-up">
        <div className="mb-5 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <Flag className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <h3 className="font-display text-d-title font-semibold text-ink-800">{t('testimonies.reportTitle') || 'Report testimony'}</h3>
        </div>

        <p className="mb-4 rounded-lg bg-parchment-100 px-3 py-2 text-d-label italic text-ink-500">
          "{testimonyTitle.slice(0, 100)}{testimonyTitle.length > 100 ? '...' : ''}"
        </p>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-d-label font-medium text-ink-600">{t('testimonies.reportReason') || 'Reason for reporting'}</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as typeof reason)}
              className="input-field py-2 text-d-body"
            >
              <option value="self_harm_concern">{t('testimonies.reportReasonSelfHarm') || 'Self-harm / Suicide concern'}</option>
              <option value="inappropriate">{t('testimonies.reportReasonInappropriate') || 'Inappropriate content'}</option>
              <option value="spam">{t('testimonies.reportReasonSpam') || 'Spam or misleading'}</option>
              <option value="harassment">{t('testimonies.reportReasonHarassment') || 'Harassment or abuse'}</option>
              <option value="other">{t('testimonies.reportReasonOther') || 'Other'}</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-d-label font-medium text-ink-600">{t('testimonies.reportNote') || 'Additional note (optional)'}</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder={t('testimonies.reportNotePlaceholder') || 'Any additional context...'}
              className="input-field resize-none text-d-body"
              maxLength={1000}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button onClick={onClose} className="btn-ghost flex-1 py-2.5">
              {t('common.cancel') || 'Cancel'}
            </button>
            <button
              onClick={async () => {
                setSubmitting(true);
                try {
                  await onSubmit(reason, note);
                } finally {
                  setSubmitting(false);
                }
              }}
              disabled={submitting}
              className="btn-primary flex-1 py-2.5"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {t('testimonies.reportSubmit') || 'Submit Report'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}