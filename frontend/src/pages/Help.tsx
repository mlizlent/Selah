import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Phone,
  MessageSquare,
  Globe,
  Shield,
  CheckCircle2,
  Clock,
  Languages,
  Loader2,
} from 'lucide-react';
import { resourcesService, type CrisisResource } from '@/services/resources';

export default function Help() {
  const { t, i18n } = useTranslation();
  const [resources, setResources] = useState<CrisisResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isSw = i18n.language === 'sw';

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await resourcesService.list('KE');
      setResources(res || []);
    } catch {
      setError(t('help.loadError') || 'Unable to load resources right now. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'emergency': return <AlertCircle className="h-5 w-5 text-red-600" />;
      case 'hotline': return <Phone className="h-5 w-5 text-primary-600" />;
      case 'text': return <MessageSquare className="h-5 w-5 text-primary-600" />;
      case 'service': return <Globe className="h-5 w-5 text-primary-600" />;
      default: return <Shield className="h-5 w-5 text-primary-600" />;
    }
  };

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
          <Loader2 className="h-8 w-8 animate-spin text-primary-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 pt-8 pb-24">
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 p-3 bg-primary-100 rounded-full mb-4">
          <AlertCircle className="h-6 w-6 text-primary-600" />
        </div>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('help.title') || 'Need Help Now?'}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-500">
          {t('help.intro') || 'You are not alone. Help is available. If you are in immediate danger, please call emergency services right away.'}
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-d-body text-red-700">
          {error}
          <button
            onClick={() => { setError(null); void loadResources(); }}
            className="mt-3 inline-flex items-center gap-1 text-d-label font-medium text-primary-600 underline underline-offset-4"
          >
            <Loader2 className="h-3 w-3 animate-spin" />
            {t('help.tryAgain') || 'Try again'}
          </button>
        </div>
      )}

      {/* Emergency note */}
      <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-xl">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="text-d-body text-red-800">
            <p className="font-medium">{t('help.emergencyTitle') || 'Immediate danger'}</p>
            <p className="mt-1">{t('help.emergencyBody') || 'If you are in immediate danger, call emergency services (999 or 112 in Kenya) right away.'}</p>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mb-8 p-4 bg-primary-50 border border-primary-200 rounded-xl">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
          <div className="text-d-body text-primary-800">
            <p className="font-medium">{t('help.disclaimerTitle') || 'Important'}</p>
            <p className="mt-1">{t('help.disclaimerBody') || 'This information is for reference only. We cannot guarantee the availability or accuracy of these resources. If you are in immediate danger, please contact emergency services directly.'}</p>
          </div>
        </div>
      </div>

      {resources.length === 0 && !error && (
        <div className="card flex flex-col items-center gap-3 p-16 text-center">
          <p className="text-d-body text-ink-500">{t('help.noResources') || 'No resources found for this region.'}</p>
        </div>
      )}

      {resources.length > 0 && (
        <div className="space-y-8">
          {['emergency', 'hotline', 'text', 'service'].map((type) => {
            const typeResources = resources.filter((r) => r.type === type);
            if (typeResources.length === 0) return null;
            return (
              <section key={type}>
                <h2 className="font-display text-d-title font-semibold text-ink-800 mb-4 flex items-center gap-2">
                  {getTypeIcon(type)}
                  {getTypeLabel(type)} ({typeResources.length})
                </h2>
                <div className="space-y-4">
                  {typeResources.map((r, i) => (
                    <div key={`${type}-${i}`} className="card p-5 hover:shadow-md transition-shadow">
                      <div className="flex flex-wrap items-start gap-4">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                          type === 'emergency' ? 'bg-red-100 text-red-600' :
                          'bg-primary-100 text-primary-600'
                        }`}>
                          {getTypeIcon(type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h3 className="font-display text-d-body font-semibold text-ink-800">{r.name}</h3>
                            {r.verified && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full">
                                <CheckCircle2 className="h-3 w-3" />
                                {t('help.verified') || 'Verified'}
                              </span>
                            )}
                            {!r.verified && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-full">
                                <Clock className="h-3 w-3" />
                                {t('help.pendingVerification') || 'Pending Verification'}
                              </span>
                            )}
                          </div>
                          <p className="text-d-body text-ink-600 mb-2">
                            {isSw && r.descriptionSw ? r.descriptionSw : r.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-4 text-d-label text-ink-500">
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5" />
                              <a
                                href={`tel:${r.contact.replace(/\s/g, '')}`}
                                className="font-medium text-primary-600 hover:underline"
                              >
                                {r.contact}
                              </a>
                            </div>
                            {r.hours && (
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5" />
                                <span>{r.hours}</span>
                              </div>
                            )}
                            {r.languages.length > 0 && (
                              <div className="flex items-center gap-1.5">
                                <Languages className="h-3.5 w-3.5" />
                                <span>{r.languages.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Footer message */}
      <div className="mt-12 p-6 bg-parchment-50 rounded-2xl border border-parchment-200 text-center">
        <p className="font-display text-d-body text-ink-700 mb-2">
          {t('help.footerMessage') || 'You matter. Your life matters. There are people who want to listen and help.'}
        </p>
        <p className="text-d-body text-ink-500">
          {t('help.footerSubtitle') || 'Please reach out to one of the resources above, or talk to someone you trust.'}
        </p>
      </div>
    </div>
  );
}
