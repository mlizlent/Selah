import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  journalService,
  type JournalEntry,
  type SaveJournalInput,
  loadDraft,
  saveDraft,
  clearDraft,
} from '@/services/journal';
import ConfirmDialog from '@/components/ConfirmDialog';

function formatEntryDate(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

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
  const [form, setForm] = useState<SaveJournalInput>({ title: null, body: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadEntries = useCallback(async (query?: string) => {
    const items = await journalService.list(query ? { query } : {});
    setEntries(items);
  }, []);

  useEffect(() => {
    let active = true;
    setError(null);
    setSavedNotice(false);

    if (isNew) {
      const draft = loadDraft(null) || '';
      setEntry(null);
      setEditMode(false);
      setForm({ title: null, body: draft });
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (isView && entryId) {
      setLoading(true);
      setEditMode(false);
      void journalService
        .get(entryId)
        .then((loaded) => {
          if (!active) return;
          setEntry(loaded);
          setForm({ title: loaded.title ?? null, body: loaded.body });
        })
        .catch(() => {
          if (!active) return;
          setEntry(null);
          setError(t('journal.notFoundBody'));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    setEntry(null);
    setEditMode(false);
    setLoading(true);
    void loadEntries(searchQuery.trim() || undefined)
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setError(t('journal.loadError'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isNew, isView, entryId, searchQuery, loadEntries, t]);

  useEffect(() => {
    if (!isNew) return;
    if (form.body.trim()) {
      saveDraft(null, form.body);
    } else {
      clearDraft(null);
    }
  }, [isNew, form.body]);

  const handleInput =
    (key: 'title' | 'body') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = e.target.value;
      setForm((prev) => ({
        ...prev,
        [key]: key === 'title' ? (value || null) : value,
      }));
    };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.body.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload: SaveJournalInput = {
        title: form.title?.trim() ? form.title.trim() : null,
        body: form.body.trimEnd(),
      };
      if (isView && entry) {
        const updated = await journalService.update(entry.id, payload);
        setEntry(updated);
        setForm({ title: updated.title ?? null, body: updated.body });
        setEditMode(false);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      } else if (isNew) {
        const created = await journalService.create(payload);
        clearDraft(null);
        navigate(`/journal/${created.id}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('journal.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    if (!entry) return;
    setError(null);
    setSavedNotice(false);
    setForm({ title: entry.title ?? null, body: entry.body });
    setEditMode(true);
  };

  const handleCancelEdit = () => {
    if (isView && entry) {
      setForm({ title: entry.title ?? null, body: entry.body });
      setEditMode(false);
      setError(null);
      return;
    }
    navigate('/journal');
  };

  const handleConfirmDelete = async () => {
    if (!entry) return;
    setDeleting(true);
    setError(null);
    try {
      await journalService.remove(entry.id);
      clearDraft(entry.id);
      setDeleteOpen(false);
      setEntry(null);
      navigate('/journal');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('journal.deleteError'));
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (isNew || isView) {
    const words = countWords(isView && !editMode && entry ? entry.body : form.body);

    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
        <div className="mb-8">
          <button
            type="button"
            onClick={() => navigate('/journal')}
            className="inline-flex items-center text-d-label font-medium text-ink-500 transition-colors hover:text-primary-700"
          >
            {t('journal.back')}
          </button>
          <p className="eyebrow mt-4 mb-2">{t('journal.badge')}</p>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
            {isNew
              ? t('journal.newTitle')
              : editMode
                ? t('journal.editTitle')
                : entry?.title || t('journal.untitled')}
          </h1>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-d-body text-red-700">
            {error}
          </div>
        )}

        {savedNotice && (
          <div className="mb-6 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-d-body text-primary-700">
            {t('journal.saved')}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <p className="text-d-body text-ink-500">{t('common.loading')}</p>
          </div>
        ) : isView && !entry ? (
          <div className="card flex flex-col items-center gap-4 p-8 text-center sm:p-14">
            <h2 className="font-display text-d-title font-semibold text-ink-800">
              {t('journal.notFoundTitle')}
            </h2>
            <p className="max-w-sm text-d-body text-ink-500">{t('journal.notFoundBody')}</p>
            <button type="button" onClick={() => navigate('/journal')} className="btn-primary mt-2">
              {t('journal.back')}
            </button>
          </div>
        ) : isView && entry && !editMode ? (
          <article className="card p-6 sm:p-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-parchment-200 pb-4 text-d-label text-ink-400">
              <span>
                {t('journal.updated')} {formatEntryDate(entry.updatedAt || entry.createdAt)}
              </span>
              <span>{t('journal.wordCount', { count: words })}</span>
            </div>

            <div className="whitespace-pre-wrap text-d-body leading-relaxed text-ink-700">
              {entry.body}
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-parchment-200 pt-6">
              <button type="button" onClick={handleEdit} className="btn-ghost flex-1 py-2.5">
                {t('journal.edit')}
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                disabled={deleting}
                className="btn-ghost flex-1 border-red-200 py-2.5 text-red-600 hover:border-red-300 hover:bg-red-50"
              >
                {deleting ? t('common.loading') : t('journal.delete')}
              </button>
            </div>
          </article>
        ) : (
          <form onSubmit={(e) => void handleSave(e)} className="card space-y-6 p-6 sm:p-8">
            <div>
              <label htmlFor="journal-title" className="mb-2 block text-d-label font-medium text-ink-700">
                {t('journal.entryTitleLabel')}
              </label>
              <input
                id="journal-title"
                value={form.title ?? ''}
                onChange={handleInput('title')}
                placeholder={t('journal.titlePlaceholder')}
                className="input-field"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="journal-body" className="text-d-label font-medium text-ink-700">
                  {t('journal.body')}
                </label>
                <span className="text-d-label text-ink-400">
                  {t('journal.wordCount', { count: words })}
                </span>
              </div>
              <textarea
                id="journal-body"
                value={form.body}
                onChange={handleInput('body')}
                rows={12}
                placeholder={t('journal.bodyPlaceholder')}
                className="input-field min-h-[260px] resize-y leading-relaxed"
              />
              {isNew && form.body.trim() && (
                <p className="mt-2 text-d-label text-ink-400">{t('journal.draftSaved')}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving || !form.body.trim()}
                className="btn-primary flex-1 py-2.5"
              >
                {saving ? t('common.loading') : isView ? t('journal.save') : t('journal.saveEntry')}
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="btn-ghost flex-1 py-2.5"
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        )}

        <ConfirmDialog
          open={deleteOpen}
          title={t('journal.confirmDeleteTitle')}
          message={t('journal.confirmDelete')}
          confirmLabel={t('journal.delete')}
          cancelLabel={t('common.cancel')}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeleteOpen(false)}
          danger
        />
      </div>
    );
  }

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">{t('journal.badge')}</p>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
            {t('journal.title')}
          </h1>
          <p className="mt-2 text-d-body text-ink-500">{t('journal.subtitle')}</p>
        </div>
        <button type="button" onClick={() => navigate('/journal/new')} className="btn-primary">
          {t('journal.newEntry')}
        </button>
      </div>

      {(entries.length > 0 || hasSearch) && (
        <div className="relative mb-6">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('journal.searchPlaceholder')}
            aria-label={t('journal.searchPlaceholder')}
            className="input-field pr-20"
          />
          {hasSearch && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full px-2.5 py-1 text-d-label font-medium text-ink-500 transition-colors hover:bg-parchment-100 hover:text-ink-700"
            >
              {t('common.clear')}
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-d-body text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <p className="text-d-body text-ink-500">{t('common.loading')}</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-16">
          <h3 className="font-display text-d-title font-medium text-ink-700">
            {hasSearch ? t('journal.noMatchesTitle') : t('journal.emptyTitle')}
          </h3>
          <p className="max-w-sm text-d-body text-ink-500">
            {hasSearch ? t('journal.noMatchesBody') : t('journal.emptyBody')}
          </p>
          {hasSearch ? (
            <button type="button" onClick={() => setSearchQuery('')} className="btn-ghost mt-2">
              {t('common.clear')}
            </button>
          ) : (
            <button type="button" onClick={() => navigate('/journal/new')} className="btn-primary mt-2">
              {t('journal.newEntry')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((item) => {
            const dateStr = formatEntryDate(item.updatedAt || item.createdAt);
            const words = countWords(item.body);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/journal/${item.id}`)}
                className="card group block w-full p-6 text-left transition-all hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md"
              >
                <div className="mb-2 flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-d-title font-semibold text-ink-800 line-clamp-1 group-hover:text-primary-700">
                    {item.title || t('journal.untitled')}
                  </h3>
                  {dateStr && (
                    <span className="shrink-0 text-d-label text-ink-400">{dateStr}</span>
                  )}
                </div>
                <p className="mb-4 text-d-body leading-relaxed text-ink-600 line-clamp-3">
                  {item.body}
                </p>
                <div className="flex items-center justify-between text-d-label">
                  <span className="text-ink-400">{t('journal.wordCount', { count: words })}</span>
                  <span className="font-medium text-primary-600">
                    {t('journal.readMore')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
