import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import type { CrisisResource } from '@/lib/supabase';

export default function CrisisResources() {
  const { t, i18n } = useTranslation();
  const [resources, setResources] = useState<CrisisResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState('KE');

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ resources: CrisisResource[] }>(`/api/crisis-resources?region=${region}`);
      setResources(res.resources || []);
    } catch {
      setResources([]);
    }
    setLoading(false);
  }, [region]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const isSw = i18n.language === 'sw';

  const getTypeLabel = (type: string) => {
    const labels: Record<string, { en: string; sw: string }> = {
      emergency: { en: 'Emergency', sw: 'Dharura' },
      hotline: { en: 'Hotline', sw: 'Simu ya Dharura' },
      text: { en: 'Text Line', sw: 'Mstari wa Ujumbe' },
      service: { en: 'Support Service', sw: 'Huduma ya Msaada' },
    };
    return labels[type]?.[isSw ? 'sw' : 'en'] || type;
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 pt-8 pb-24">
        <div className="flex justify-center py-20">
          <p className="text-d-body text-ink-500">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 pt-8 pb-24">
      <div className="mb-10 text-center">
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('crisis.title') || 'Need Help Now?'}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-500">
          {t('crisis.subtitle') || 'You are not alone. Help is available 24/7. If you are in immediate danger, please call emergency services.'}
        </p>
      </div>

      {/* Region selector */}
      <div className="mb-8 flex flex-wrap items-center justify-center gap-4">
        <span className="text-d-label text-ink-500">{t('crisis.region') || 'Region:'}</span>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="input-field py-2 text-d-body w-auto"
        >
          <option value="KE">{t('crisis.regionKE') || 'Kenya (KE)'}</option>
          <option value="XX">{t('crisis.regionGlobal') || 'International / Other'}</option>
        </select>
      </div>

      {/* Disclaimer */}
      <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <div className="text-d-body text-amber-800">
          <p className="font-medium">{t('crisis.disclaimerTitle') || 'Important'}</p>
          <p className="mt-1">{t('crisis.disclaimerBody') || 'This information is for reference only. We cannot guarantee the availability or accuracy of these resources. If you are in immediate danger, please contact emergency services directly (999/112 in Kenya).'}</p>
        </div>
      </div>

      {/* Resources grouped by type */}
      <div className="space-y-8">
        {['emergency', 'hotline', 'text', 'service'].map((type) => {
          const typeResources = resources.filter((r) => r.type === type);
          if (typeResources.length === 0) return null;
          return (
            <section key={type}>
              <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4">
                {getTypeLabel(type)} ({typeResources.length})
              </h2>
              <div className="space-y-4">
                {typeResources.map((r, i) => (
                  <div key={`${type}-${i}`} className="card p-5 hover:shadow-md transition-shadow">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-display text-d-body font-semibold text-ink-800">{isSw && r.description_sw ? r.description_sw.split('.')[0] : r.name}</h3>
                        {r.verified && (
                          <span className="inline-flex items-center px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full">
                            {t('crisis.verified') || 'Verified'}
                          </span>
                        )}
                        {!r.verified && (
                          <span className="inline-flex items-center px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full">
                            {t('crisis.pendingVerification') || 'Pending Verification'}
                          </span>
                        )}
                      </div>
                      <p className="text-d-body text-ink-600 mb-2">
                        {isSw && r.description_sw ? r.description_sw : r.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-d-label text-ink-500">
                        <a href={`tel:${r.contact.replace(/\s/g, '')}`} className="font-medium text-ink-700 hover:underline">
                          {r.contact}
                        </a>
                        {r.hours && <span>{r.hours}</span>}
                        {r.languages.length > 0 && <span>{r.languages.join(', ')}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Footer message */}
      <div className="mt-12 p-6 bg-parchment-50 rounded-2xl border border-parchment-200 text-center">
        <p className="font-display text-d-body text-ink-700 mb-2">
          {t('crisis.footerMessage') || 'You matter. Your life matters. There are people who want to listen and help.'}
        </p>
        <p className="text-d-body text-ink-500">
          {t('crisis.footerSubtitle') || 'Please reach out to one of the resources above, or talk to someone you trust.'}
        </p>
      </div>
    </div>
  );
}