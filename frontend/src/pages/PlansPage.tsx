import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Play, ChevronLeft, ChevronRight, CheckCircle2, Loader2, Flame, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { plansService, type ReadingPlan, type PlanDay } from '@/services/plans';

interface DayView {
  plan: ReadingPlan;
  day: PlanDay;
  dayNumber: number;
  progress: { completed: number; total: number };
  prevDay: number | null;
  nextDay: number | null;
}

export default function PlansPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { planId, dayNumber } = useParams<{ planId?: string; dayNumber?: string }>();
  const isList = !planId;
  const isDay = Boolean(dayNumber);

  const [plans, setPlans] = useState<ReadingPlan[]>([]);
  const [plan, setPlan] = useState<ReadingPlan | null>(null);
  const [day, setDay] = useState<DayView | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const dayCompleted = (p: ReadingPlan, dayNum: number): boolean => Boolean(p.days[dayNum]?.completed);

  const loadPlans = useCallback(async () => {
    try {
      setPlans(await plansService.list());
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPlan = useCallback(async (id: string) => {
    try {
      setPlan(await plansService.get(id));
    } catch {
      setPlan(null);
    }
  }, []);

  const loadDay = useCallback(async (id: string, dayNum: number) => {
    try {
      setDay(await plansService.day(id, dayNum));
    } catch {
      setDay(null);
    }
  }, []);

  useEffect(() => {
    if (isList) {
      void loadPlans();
    } else if (planId && !isDay) {
      setLoading(true);
      void loadPlan(planId).finally(() => setLoading(false));
    } else if (planId && dayNumber) {
      setLoading(true);
      void loadDay(planId, Number(dayNumber)).finally(() => setLoading(false));
    }
  }, [isList, planId, isDay, dayNumber, loadPlans, loadPlan, loadDay]);

  const handleStart = async (id: string) => {
    setSaving(id);
    try {
      const updated = await plansService.progress(id, 'start');
      setPlan(updated);
    } catch {
      // silent
    } finally {
      setSaving(null);
    }
  };

  const handleToggleDay = async (id: string, dayNum: number, completed: boolean) => {
    setSaving(id);
    try {
      const updated = await plansService.progress(id, completed ? 'reopen-day' : 'complete-day', dayNum);
      setPlan(updated);
      const refreshed = await plansService.day(id, dayNum);
      setDay(refreshed);
    } catch {
      // silent
    } finally {
      setSaving(null);
    }
  };

  if (isList) {
    return (
      <div className="mx-auto max-w-5xl px-6 pt-8 pb-24">
        <div className="mb-10 text-center">
          <p className="eyebrow mb-3">{t('plans.badge') || 'Reading plans'}</p>
          <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
            {t('plans.title') || 'Popping Plans'}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-ink-500">
            {t('plans.subtitle') || 'Walk through Scripture one day at a time.'}
          </p>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-64 p-6 animate-pulse" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-16">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-500">
              <BookOpen className="h-6 w-6" strokeWidth={1.5} />
            </span>
            <h3 className="font-display text-d-title font-medium text-ink-700">
              {t('plans.emptyTitle') || 'No plans yet'}
            </h3>
            <p className="max-w-sm text-d-body text-ink-500">
              {t('plans.emptyBody') || 'Plans will appear here.'}
            </p>
          </div>
        ) : (
          <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onStart={handleStart} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (isDay && day) {
    const { plan: p, day: d, progress, prevDay, nextDay } = day;
    return (
      <div className="mx-auto max-w-2xl px-6 pt-8 pb-24">
        <button
          onClick={() => navigate(`/popping/plans/${planId}`)}
          className="inline-flex items-center gap-2 text-d-label text-ink-500 hover:text-ink-700 transition-colors mb-6"
        >
          <ChevronLeft className="h-4 w-4" /> {t('plans.backToPlan') || 'Back to plan'}
        </button>
        <div className="card p-8 sm:p-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-d-label uppercase tracking-wide text-ink-400 mb-1">
                {t('plans.day') || 'Day'} {d.dayNumber}
              </p>
              <h2 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">{d.title}</h2>
            </div>
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${progress.completed === progress.total ? 'bg-emerald-100 text-emerald-700' : 'bg-primary-100 text-primary-700'}`}>
              {progress.completed}/{progress.total} {t('plans.daysCompleted') || 'days'}
            </span>
          </div>

          <div className="mb-6">
            <h3 className="text-d-title font-semibold text-ink-800 mb-2">{t('plans.scripture') || 'Scripture'}</h3>
            <p className="text-d-body leading-relaxed text-ink-700 italic">{d.scriptureReference}</p>
          </div>

          <div className="mb-6">
            <h3 className="text-d-title font-semibold text-ink-800 mb-2">{t('plans.reflection') || 'Reflection'}</h3>
            <p className="text-d-body leading-relaxed text-ink-600">{d.reflection}</p>
          </div>

          {d.prayerPrompt && (
            <div className="mb-8 rounded-xl border-l-2 border-gold-400 bg-parchment-100/70 px-5 py-4">
              <h3 className="text-d-label font-medium text-gold-600 mb-2 uppercase tracking-wide">
                {t('plans.prayerPrompt') || 'Prayer prompt'}
              </h3>
              <p className="text-d-body leading-relaxed text-ink-700">{d.prayerPrompt}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-parchment-200">
            <div className="flex items-center gap-3">
              {prevDay !== null && (
                <button
                  onClick={() => navigate(`/popping/plans/${planId}/day/${prevDay}`)}
                  className="p-2 rounded-lg text-ink-500 hover:bg-parchment-100 transition-colors"
                  title={t('plans.prevDay') || 'Previous day'}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {nextDay !== null && (
                <button
                  onClick={() => navigate(`/popping/plans/${planId}/day/${nextDay}`)}
                  className="p-2 rounded-lg text-ink-500 hover:bg-parchment-100 transition-colors"
                  title={t('plans.nextDay') || 'Next day'}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>
            <button
              onClick={() => handleToggleDay(planId, d.dayNumber, !dayCompleted(p, d.dayNumber))}
              disabled={saving === planId}
              className="btn-primary"
            >
              {saving === planId ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {dayCompleted(p, d.dayNumber) ? t('plans.reopenDay') || 'Reopen day' : t('plans.completeDay') || 'Complete day'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-8 pb-24 flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-400" />
      </div>
    );
  }

  const completedCount = Object.values(plan.days).filter((d) => d.completed).length;

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <button
        onClick={() => navigate('/popping/plans')}
        className="inline-flex items-center gap-2 text-d-label text-ink-500 hover:text-ink-700 transition-colors mb-6"
      >
        <ChevronLeft className="h-4 w-4" /> {t('plans.back') || 'Back to plans'}
      </button>
      <div className="mb-10">
        <p className="eyebrow mb-2">{t('plans.badge') || 'Reading plans'}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {plan.title}
        </h1>
        <p className="mt-2 text-d-body text-ink-500">{plan.description}</p>
      </div>

      <div className="mb-8">
        <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5 text-primary-600" strokeWidth={1.5} />
          {t('plans.progress') || 'Progress'}
        </h2>
        <div className="w-full bg-parchment-200 rounded-full h-3">
          <div
            className="bg-primary-600 h-3 rounded-full transition-all duration-500"
            style={{ width: `${Math.round((completedCount / plan.durationDays) * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-d-label text-ink-500">
          {completedCount} of {plan.durationDays} {t('plans.daysCompleted') || 'days completed'} — {plan.status}
        </p>
        {plan.status !== 'active' && plan.status !== 'completed' && (
          <button
            onClick={() => handleStart(plan.id)}
            disabled={saving === plan.id}
            className="mt-4 btn-primary"
          >
            {saving === plan.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {t('plans.start') || 'Start plan'}
          </button>
        )}
      </div>

      <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4">
        {t('plans.days') || 'Days'}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(plan.days).map(([num, status]) => {
          const dayNum = Number(num);
          const dayContent = day && day.dayNumber === dayNum ? day.day : null;
          return (
            <button
              key={num}
              onClick={() => navigate(`/popping/plans/${plan.id}/day/${dayNum}`)}
              className={`rounded-xl border p-4 text-left transition-colors ${status.completed ? 'bg-primary-50 border-primary-200' : 'bg-parchment-50 border-parchment-200 hover:border-primary-200'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-d-label font-medium text-ink-700">Day {dayNum}</span>
                {status.completed && <CheckCircle2 className="h-4 w-4 text-primary-600" />}
              </div>
              {dayContent && <h4 className="text-d-body font-semibold text-ink-800 line-clamp-1">{dayContent.title}</h4>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlanCard({ plan, onStart }: { plan: ReadingPlan; onStart: (id: string) => void }) {
  const { t } = useTranslation();
  const completedCount = Object.values(plan.days).filter((d) => d.completed).length;

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-display text-d-title font-semibold text-ink-800 line-clamp-1">{plan.title}</h3>
          <p className="mt-1 text-d-body text-ink-500 line-clamp-2">{plan.description}</p>
        </div>
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          plan.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
          plan.status === 'active' ? 'bg-primary-100 text-primary-700' :
          'bg-parchment-200 text-ink-500'
        }`}>
          {plan.status}
        </span>
      </div>
      <div className="mt-2 text-d-label text-ink-400 mb-4">
        {completedCount} of {plan.durationDays} {t('plans.daysCompleted') || 'days'}
      </div>
      <button
        onClick={() => onStart(plan.id)}
        disabled={plan.status === 'completed'}
        className="w-full rounded-xl border border-parchment-200 bg-parchment-50 px-4 py-3 text-left text-d-body font-medium text-ink-700 hover:bg-primary-50 hover:text-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {plan.status === 'completed' ? t('plans.completed') || 'Completed' : t('plans.start') || 'Start plan'}
      </button>
    </div>
  );
}
