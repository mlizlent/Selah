import { Outlet, useLocation } from 'react-router-dom';
import TabBar from '@/components/TabBar';
import { useTranslation } from 'react-i18next';

const TABS: { id: string; labelKey: string; path: string }[] = [
  { id: 'share', labelKey: 'prayer.tabShare', path: '/prayer/share' },
  { id: 'mine', labelKey: 'prayer.tabMine', path: '/prayer/mine' },
  { id: 'wall', labelKey: 'prayer.tabWall', path: '/prayer/wall' },
];

export default function PrayerHub() {
  const { t } = useTranslation();
  const location = useLocation();

  const activeId = TABS.find((tab) => location.pathname.startsWith(tab.path))?.id || 'share';

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8 pb-24">
      <div className="mb-10 text-center">
        <p className="eyebrow mb-3">{t('prayer.badge')}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('prayer.title')}
        </h1>
      </div>
      <TabBar tabs={TABS} activeId={activeId} />
      <Outlet />
    </div>
  );
}
