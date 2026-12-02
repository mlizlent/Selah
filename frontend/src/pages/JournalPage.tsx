import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Plus, Edit2, Trash2, Loader2, ChevronRight, Clock, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { journalService, type JournalEntry, type SaveJournalInput, loadDraft, saveDraft, clearDraft } from '@/services/journal';

export default function JournalPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { entryId } = useParams<{ entryId?: string }>();
  const location = useLocation();
  const isNew = location.pathname === '/journal/new';
  const isView = Boolean(entryId) && !isNew;

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SaveJournalInput>({ body: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  const loadEntries = useCallback(async () => {
    try {
      setEntries(await journalService.list());
    } catch {
      setEntries([]);
    }
  }, []);

  const loadEntry = useCallback(async (id: string) => {
    try {
      setEntry(await journalService.get(id));
    } catch {
      setEntry(null);
    }
  }, []);

  useEffect(() => {
    if (isNew || isView) {
      const initial = entryId ? (entry ? entry.body : loadDraft(entryId || '')) : loadDraft(null);
      setForm({ body: typeof initial === 'string' ? initial : '', title: entry?.title ?? null });
      if (isView && entryId) {
        void loadEntry(entryId);
      }
      return;
    }
    setLoading(true);
    void loadEntries().finally(() => setLoading(false));
  }, [isNew, isView, entryId, entry, loadEntries, loadEntry]);

  useEffect(() => {
    if (!isNew && !isView && form.body) {
      saveDraft(null, form.body);
    }
  }, [isNew, isView, form.body]);

  const handleInput = (key: keyof SaveJournalInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [key]: e.target.value });
  };

  const handleSave = async () => {
    if (!form.body.trim()) return;
    setSaving(true);
    try {
      if (isView && entry) {
        await journalService.update(entry.id, { ...form, title: form.title ?? null });
        clearDraft(null);
        navigate(`/journal/${entry.id}`);
      } else if (isNew) {
        const created = await journalService.create({ ...form, title: form.title ?? null });
        clearDraft(null);
        navigate(`/journal/${created.id}`);
      } else {
        await journalService.create({ ...form, title: form.title ?? null });
        clearDraft(null);
        void loadEntries();
      }
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    setEditMode(true);
    if (entry) {
      setForm({ body: entry.body, title: entry.title ?? null });
    }
  };

  const handleDelete = async () => {
    if (!entry) return;
    if (!window.confirm(t('journal.confirmDelete') || 'Delete this journal entry?')) return;
    setDeleting(entry.id);
    try {
      await journalService.remove(entry.id);
      clearDraft(entry.id);
      setEntry(null);
      setDeleting(null);
      navigate('/journal');
    } catch {
      setDeleting(null);
    }
  };

  if (isNew || isView) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="mb-8">
          <button
            onClick={() => navigate('/journal')}
            className="inline-flex items-center gap-2 text-d-label text-ink-500 hover:text-ink-700 transition-colors"
          >
            <ChevronRight className="h-4 w-4 transform -rotate-90" /> {t('journal.back') || 'Back to journal'}
          </button>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display mt-2">
            {isNew ? t('journal.newTitle') || 'New entry' : t('journal.entryTitle') || 'Journal entry'}
          </h1>
        </div>

        {loading && !entry && <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary-400" /></div>}

        {!loading && (!isView || entry) && (
          <form onSubmit={(e) => { e.preventDefault(); void handleSave(); }} className="space-y-6">
            <div>
              <label className="mb-2 block text-d-label font-medium text-ink-700">
                {t('journal.title') || 'Title'}
              </label>
              <input
                value={form.title ?? ''}
                onChange={handleInput('title')}
                placeholder={t('journal.titlePlaceholder') || 'What is on your heart?'}
                className="input-field"
                disabled={isView && !editMode}
              />
            </div>
            <div>
              <label className="mb-2 block text-d-label font-medium text-ink-700">
                {t('journal.body') || 'Entry'}
              </label>
              <textarea
                value={form.body}
                onChange={handleInput('body')}
                rows={12}
                placeholder={t('journal.bodyPlaceholder') || 'Write freely. This is your quiet space.'}
                className="input-field resize-none"
                disabled={isView && !editMode}
              />
            </div>
            {isView && entry && (
              <p className="text-d-label text-ink-400">
                {t('journal.updated') || 'Updated'} {new Date(entry.updatedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
              </p>
            )}
            <div className="flex gap-3 pt-2">
              {isView && entry && !editMode ? (
                <>
                  <button onClick={handleEdit} className="btn-ghost flex-1 py-2.5">
                    <Edit2 className="h-4 w-4" /> {t('journal.edit') || 'Edit'}
                  </button>
                  <button onClick={handleDelete} disabled={deleting === entry.id} className="btn-ghost flex-1 py-2.5 text-red-600 hover:bg-red-50">
                    {deleting === entry.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    {t('journal.delete') || 'Delete'}
                  </button>
                </>
              ) : (
                <>
                  <button type="submit" disabled={saving || !form.body.trim()} className="btn-primary flex-1 py-2.5">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {t(isView ? 'journal.save' : 'journal.saveEntry') || (isView ? 'Save' : 'Save entry')}
                  </button>
                  <button
                    onClick={() => navigate(isView ? `/journal/${entry!.id}` : '/journal')}
                    className="btn-ghost flex-1 py-2.5"
                  >
                    {t('common.cancel') || 'Cancel'}
                  </button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <p className="eyebrow mb-2">{t('journal.badge') || 'My journal'}</p>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
            {t('journal.title') || 'Journal'}
          </h1>
        </div>
        <button onClick={() => navigate('/journal/new')} className="btn-primary">
          <Plus className="h-4 w-4" /> {t('journal.newEntry') || 'New entry'}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary-400" /></div>
      ) : entries.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-16">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-500">
            <Clock className="h-6 w-6" strokeWidth={1.5} />
          </span>
          <h3 className="font-display text-d-title font-medium text-ink-700">
            {t('journal.emptyTitle') || 'No entries yet'}
          </h3>
          <p className="max-w-sm text-d-body text-ink-500">
            {t('journal.emptyBody') || 'Your journal entries will appear here. Start by writing a new entry.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {entries.map((entry) => (
            <div key={entry.id} className="card p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-d-title font-semibold text-ink-800 line-clamp-1">
                  {entry.title || t('journal.untitled') || 'Untitled'}
                </h3>
                <span className="text-d-label text-ink-400">
                  {new Date(entry.updatedAt || entry.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                </span>
              </div>
              <p className="text-d-body leading-relaxed text-ink-600 mb-4 line-clamp-2">{entry.body}</p>
              <button
                onClick={() => navigate(`/journal/${entry.id}`)}
                className="inline-flex items-center gap-2 text-d-body font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                {t('journal.readMore') || 'Read more'} <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
