import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  filterByTheme,
  togglePrayer,
  reportDialogReducer,
  initialReportDialogState,
  type ReportDialogState,
  type ReportDialogAction,
} from '@/lib/prayerRoomFeed';
import { prayerRoomMockPosts, type PrayerRoomPost, type PrayerRoomTheme } from '@/services/prayerRoomMock';

const CHIP_THEMES: { value: 'anxiety' | 'grief' | 'health' | 'family' | 'finances' | 'faith'; labelKey: string }[] = [
  { value: 'anxiety', labelKey: 'prayerRoom.chip.anxiety' },
  { value: 'grief', labelKey: 'prayerRoom.chip.grief' },
  { value: 'health', labelKey: 'prayerRoom.chip.health' },
  { value: 'family', labelKey: 'prayerRoom.chip.family' },
  { value: 'finances', labelKey: 'prayerRoom.chip.finances' },
  { value: 'faith', labelKey: 'prayerRoom.chip.faith' },
];

const REPORT_REASONS: { value: string; labelKey: string }[] = [
  { value: 'danger', labelKey: 'prayerRoom.reasonDanger' },
  { value: 'personal', labelKey: 'prayerRoom.reasonPersonal' },
  { value: 'spam', labelKey: 'prayerRoom.reasonSpam' },
  { value: 'harassment', labelKey: 'prayerRoom.reasonHarassment' },
  { value: 'other', labelKey: 'prayerRoom.reasonOther' },
];

export default function PrayerRoom() {
  const { t } = useTranslation();

  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading');
  const [posts, setPosts] = useState<PrayerRoomPost[]>([]);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [readOpenId, setReadOpenId] = useState<string | null>(null);
  const [report, dispatchReport] = useReducer<React.Reducer<ReportDialogState, ReportDialogAction>>(reportDialogReducer, initialReportDialogState);
  const [reportConfirmed, setReportConfirmed] = useState(false);
  const [prayForAnotherPressed, setPrayForAnotherPressed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPosts(prayerRoomMockPosts.slice());
      setStatus('idle');
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const visible = useMemo(() => filterByTheme(posts.filter((post) => !hiddenIds.has(post.id)), themeFilter as PrayerRoomTheme), [posts, hiddenIds, themeFilter]);

  const handlePray = useCallback((post: PrayerRoomPost) => {
    setPosts((current) =>
      current.map((p) => (p.id === post.id ? togglePrayer(p) : p))
    );
  }, []);

  const handleHide = useCallback((id: string) => {
    setHiddenIds((previous) => {
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  }, []);

  const handleReportOpen = useCallback((id: string) => {
    setReportConfirmed(false);
    dispatchReport({ type: 'OPEN', postId: id });
  }, []);

  const handleReportSubmit = useCallback(() => {
    dispatchReport({ type: 'SUBMIT' });
    setReportConfirmed(true);
  }, []);

  const handleReportClose = useCallback(() => {
    dispatchReport({ type: 'CLOSE' });
    setReportConfirmed(false);
  }, []);

  const handleRetry = useCallback(() => {
    setStatus('loading');
    setReportConfirmed(false);
    void setTimeout(() => {
      setPosts(prayerRoomMockPosts.slice());
      setStatus('idle');
    }, 400);
  }, []);

  return (
    <div className="prayer-room min-h-screen flex flex-col font-karla text-[rgb(var(--pr-text))] bg-[rgb(var(--pr-bg))]" role="region" aria-label="Prayer Room">
      <div className="absolute -top-40 -right-40 w-[640px] h-[640px] rounded-full bg-[var(--pr-glow-violet)] blur-[128px] pointer-events-none" />
      <div className="absolute -bottom-64 -left-48 w-[560px] h-[560px] rounded-full bg-[var(--pr-glow-gold)] blur-[96px] pointer-events-none" />
      {status === 'loading' ? (
        <PrayerRoomLoading />
      ) : status === 'error' ? (
        <PrayerRoomError onRetry={handleRetry} />
      ) : (
        <div className="relative mx-auto max-w-[1180px] px-12 pt-8 pb-24 space-y-7">
          <HeroRow />
          <ChipRow themeFilter={themeFilter} setThemeFilter={setThemeFilter} />
          {visible.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-[18px]">
                {visible.map((post) => (
                  <PrayerCard key={post.id} post={post} onPray={handlePray} onHide={handleHide} onReportOpen={handleReportOpen} />
                ))}
              </div>
              <div className="mt-4 flex justify-center">
                <PrayForAnotherButton
                  pressed={prayForAnotherPressed}
                  onPressedChange={setPrayForAnotherPressed}
                />
              </div>
              {reportConfirmed && (
                <p className="mt-6 text-center text-[14px] font-semibold text-[rgb(var(--pr-text-muted))]">
                  {t('prayerRoom.reportSent')}
                </p>
              )}
            </>
          )}
          <PrayerRoomReadDialog
            open={readOpenId !== null}
            post={visible.find((post) => post.id === readOpenId)}
            onPray={handlePray}
            onClose={() => setReadOpenId(null)}
          />
          <PrayerRoomReportDialog
            open={report.open}
            reason={report.reason}
            note={report.note}
            onReasonChange={dispatchReport}
            onNoteChange={dispatchReport}
            onSubmit={handleReportSubmit}
            onClose={handleReportClose}
          />
        </div>
      )}
    </div>
  );
}

function HeroRow() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="font-serif font-semibold text-[60px] leading-[1] text-[rgb(var(--pr-text-heading))]">
          {t('prayerRoom.title')}
        </h1>
        <p className="mt-3 text-[18px] text-[rgb(var(--pr-text-muted))]">
          {t('prayerRoom.subtitle')}
        </p>
      </div>
    </div>
  );
}

function ChipRow({ themeFilter, setThemeFilter }: { themeFilter: string; setThemeFilter: (theme: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <ThemeChip labelKey="prayerRoom.chip.all" active={themeFilter === 'all'} onSelect={() => setThemeFilter('all')} />
      {CHIP_THEMES.map((theme) => (
        <ThemeChip
          key={theme.value}
          labelKey={theme.labelKey}
          active={themeFilter === theme.value}
          onSelect={() => setThemeFilter(theme.value)}
        />
      ))}
    </div>
  );
}

function ThemeChip({ labelKey, active, onSelect }: { labelKey: string; active: boolean; onSelect: () => void }) {
  const { t } = useTranslation();

  return (
    <button
      aria-pressed={active}
      onClick={onSelect}
      className={`rounded-full h-12 px-4 font-semibold transition-colors ${
        active
          ? 'border-[rgb(var(--pr-primary))] bg-[rgba(var(--pr-primary),0.22)] text-[rgb(var(--pr-primary-link))]'
          : 'border-[rgba(255,255,255,0.14)] bg-transparent text-[rgb(var(--pr-text-muted))] hover:text-[rgb(var(--pr-text))]'
      }`}
    >
      {t(labelKey)}
    </button>
  );
}

function EmptyState() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-12 text-center rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)]">
      <p className="text-[16px] font-semibold text-[rgb(var(--pr-text-muted))]">{t('prayerRoom.emptyTitle')}</p>
    </div>
  );
}

function PrayerCard({
  post,
  onPray,
  onHide,
  onReportOpen,
}: {
  post: PrayerRoomPost;
  onPray: (post: PrayerRoomPost) => void;
  onHide: (id: string) => void;
  onReportOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="flex flex-col gap-[14px] p-[22px] rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)] break-inside-avoid">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-semibold text-[rgb(var(--pr-text-muted))]">{t('prayerRoom.anonymous')}</span>
          <span className="bg-[rgba(var(--pr-primary),0.18)] text-[rgb(var(--pr-primary-link))] text-[12px] font-semibold rounded-full px-3 py-1">
            {post.theme.charAt(0).toUpperCase() + post.theme.slice(1)}
          </span>
        </div>
        <span className="text-[12px] text-[rgb(var(--pr-text-subtle))]">{post.time}</span>
      </div>
      {post.answered && (
        <span className="inline-flex items-center border border-[rgba(var(--pr-gold),0.4)] bg-[rgba(var(--pr-gold),0.14)] text-[rgb(var(--pr-gold))] text-[12px] font-semibold rounded-full px-3 py-1">
          {t('prayerRoom.answered')}
        </span>
      )}
      <p className={`${expanded ? '' : 'pr-clamp-4'} text-[17px] leading-[1.6] text-[rgb(var(--pr-text))]`}>
        {post.text}
      </p>
      {!expanded && (
        <a
          onClick={(e) => {
            e.preventDefault();
            setExpanded(true);
          }}
          className="inline-flex items-center text-[14px] font-medium text-[rgb(var(--pr-primary-light))] hover:text-[rgb(var(--pr-primary-link))] underline"
        >
          {t('prayerRoom.readMore')}
        </a>
      )}
      {expanded && (
        <button
          onClick={(e) => {
            e.preventDefault();
            setExpanded(false);
          }}
          className="inline-flex items-center text-[14px] font-medium text-[rgb(var(--pr-primary-light))] hover:text-[rgb(var(--pr-primary-link))] underline"
        >
          {t('prayerRoom.readLess')}
        </button>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PrayerToggleButton post={post} onPray={onPray} />
          <span className="text-[14px] font-semibold text-[rgb(var(--pr-text-muted))]">
            {t('prayerRoom.praying', { count: post.count })}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onHide(post.id)}
            className="h-11 px-3 text-[14px] text-[rgb(var(--pr-text-subtle))] hover:text-[rgb(var(--pr-text-muted))]"
          >
            {t('prayerRoom.hide')}
          </button>
          <button
            onClick={() => onReportOpen(post.id)}
            className="h-11 px-3 text-[14px] text-[rgb(var(--pr-text-subtle))] hover:text-[rgb(var(--pr-text-muted))]"
          >
            {t('prayerRoom.report')}
          </button>
        </div>
      </div>
    </article>
  );
}

function PrayerToggleButton({
  post,
  onPray,
}: {
  post: PrayerRoomPost;
  onPray: (post: PrayerRoomPost) => void;
}) {
  const { t } = useTranslation();
  const active = post.prayedByMe;

  return (
    <button
      aria-pressed={active}
      onClick={() => onPray(post)}
      className={`rounded-full h-12 px-5 font-bold text-[17px] transition-all ${
        active
          ? 'bg-[rgb(var(--pr-primary-filled))] border-[rgb(var(--pr-primary))] text-white shadow-[0_0_26px_rgba(var(--pr-primary),0.5)]'
          : 'border-[rgba(var(--pr-primary-light),0.55)] bg-transparent text-[rgb(var(--pr-primary-light))] hover:text-[rgb(var(--pr-text))] hover:bg-[rgba(255,255,255,0.03)]'
      }`}
    >
      {active ? t('prayerRoom.prayed') : t('prayerRoom.pray')}
    </button>
  );
}

function PrayForAnotherButton({
  pressed,
  onPressedChange,
}: {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onPointerDown={() => onPressedChange(true)}
        onPointerUp={() => onPressedChange(false)}
        onPointerLeave={() => onPressedChange(false)}
        className={`rounded-full h-14 min-w-[220px] px-8 font-bold text-[17px] text-white bg-[rgb(var(--pr-primary-filled))] shadow-[0_0_26px_rgba(var(--pr-primary-filled),0.35)] active:scale-95 ${pressed ? 'scale-[0.98]' : ''}`}
      >
        {t('prayerRoom.prayForAnother')}
      </button>
    </div>
  );
}

function PrayerRoomLoading() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-[1180px] px-12 pt-8 pb-24">
      <div className="rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)] p-6 flex flex-col gap-3">
        <span className="h-4 w-32 rounded-full bg-[rgba(255,255,255,0.08)] animate-pulse" />
        <span className="h-4 w-48 rounded-full bg-[rgba(255,255,255,0.08)] animate-pulse" />
        <span className="h-4 w-64 rounded-full bg-[rgba(255,255,255,0.08)] animate-pulse" />
      </div>
      <p className="mt-6 text-center text-[14px] text-[rgb(var(--pr-text-muted))]">{t('prayerRoom.loading')}</p>
    </div>
  );
}

function PrayerRoomError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-[1180px] px-12 pt-8 pb-24">
      <div className="rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)] p-6 text-center">
        <h2 className="text-[18px] font-semibold text-[rgb(var(--pr-text-heading))]">{t('prayerRoom.errorTitle')}</h2>
        <p className="mt-2 text-[14px] text-[rgb(var(--pr-text-muted))]">{t('prayerRoom.errorBody')}</p>
        <button
          onClick={onRetry}
          className="mt-6 rounded-full h-11 px-4 font-semibold text-[14px] text-white bg-[rgb(var(--pr-primary-filled))] hover:opacity-90"
        >
          {t('prayerRoom.retry')}
        </button>
      </div>
    </div>
  );
}

function PrayerRoomReadDialog({
  open,
  post,
  onPray,
  onClose,
}: {
  open: boolean;
  post: PrayerRoomPost | null | undefined;
  onPray: (post: PrayerRoomPost) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        cycleFocus(dialogRef.current, e.shiftKey);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) firstRef.current?.focus();
  }, [open]);

  if (!open || !post) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div ref={dialogRef} className="relative w-full max-w-md rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)] p-6 text-[rgb(var(--pr-text))]">
          <h2 id="pr-read-dialog-title" ref={firstRef} className="font-serif font-semibold text-[28px] leading-[1.2] text-[rgb(var(--pr-text-heading))]">
            {t('prayerRoom.dialogTitle')}
          </h2>
          <p className="mt-4 text-[17px] leading-[1.6] text-[rgb(var(--pr-text))]">{post.text}</p>
          <div className="mt-6">
            <PrayerToggleButton post={post} onPray={onPray} />
          </div>
          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="h-11 px-4 font-semibold text-[14px] text-[rgb(var(--pr-text-subtle))] hover:text-[rgb(var(--pr-text-muted))]"
            >
              {t('prayerRoom.close')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function PrayerRoomReportDialog({
  open,
  reason,
  note,
  onReasonChange,
  onNoteChange,
  onSubmit,
  onClose,
}: {
  open: boolean;
  reason: string;
  note: string;
  onReasonChange: (action: ReportDialogAction) => void;
  onNoteChange: (action: ReportDialogAction) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        cycleFocus(dialogRef.current, e.shiftKey);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) firstRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div ref={dialogRef} className="relative w-full max-w-md rounded-[24px] border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.05)] shadow-[0_12px_34px_rgba(0,0,0,0.28)] p-6 text-[rgb(var(--pr-text))]">
          <h2 id="pr-report-dialog-title" ref={firstRef} className="font-serif font-semibold text-[28px] leading-[1.2] text-[rgb(var(--pr-text-heading))]">
            {t('prayerRoom.reportTitle')}
          </h2>
          <label htmlFor="pr-report-reason" className="mt-2 block text-[14px] text-[rgb(var(--pr-text-muted))]">
            {t('prayerRoom.reportReason')}
          </label>
          <select
            id="pr-report-reason"
            value={reason}
            onChange={(e) => onReasonChange({ type: 'SET_REASON', reason: e.target.value })}
            className="mt-2 w-full rounded-[12px] border border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.03)] px-3 py-2.5 text-[14px] text-[rgb(var(--pr-text))]"
          >
            <option value="">{t('prayerRoom.reportReasonPlaceholder')}</option>
            {REPORT_REASONS.map((reasonOption) => (
              <option key={reasonOption.value} value={reasonOption.value}>
                {t(reasonOption.labelKey)}
              </option>
            ))}
          </select>
          <div className="mt-4">
            <label className="mb-2 block text-[14px] text-[rgb(var(--pr-text-muted))]">{t('prayerRoom.reportNote')}</label>
            <textarea
              value={note}
              onChange={(e) => onNoteChange({ type: 'SET_NOTE', note: e.target.value })}
              rows={3}
              placeholder={t('prayerRoom.reportNotePlaceholder')}
              className="w-full rounded-[12px] border border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.03)] px-3 py-2.5 text-[14px] text-[rgb(var(--pr-text))]"
            />
          </div>
          <div className="mt-6 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 h-11 rounded-full font-semibold text-[14px] text-[rgb(var(--pr-text-subtle))] hover:text-[rgb(var(--pr-text-muted))]"
            >
              {t('prayerRoom.close')}
            </button>
            <button
              onClick={onSubmit}
              className="flex-1 h-11 rounded-full font-semibold text-[14px] text-white bg-[rgb(var(--pr-primary-filled))] hover:opacity-90"
            >
              {t('prayerRoom.reportSend')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function cycleFocus(container: HTMLElement | null, backward: boolean) {
  if (!container) return;
  const focusables = Array.from(container.querySelectorAll<HTMLElement>('button, [href], input, select, textarea'));
  if (!focusables.length) return;
  const active = document.activeElement as HTMLElement | null;
  const index = active ? focusables.indexOf(active) : -1;
  let resolved = index;
  if (backward) resolved = resolved <= 0 ? focusables.length - 1 : resolved - 1;
  else resolved = resolved >= focusables.length - 1 ? 0 : resolved + 1;
  focusables[resolved]?.focus();
}
