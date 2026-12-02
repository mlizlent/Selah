import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface TabItem {
  id: string;
  labelKey: string;
  path: string;
}

interface TabBarProps {
  tabs: TabItem[];
  activeId: string;
}

export default function TabBar({ tabs, activeId }: TabBarProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <nav
      role="tablist"
      aria-label={t('tabs.ariaLabel') || 'Section tabs'}
      className="flex flex-wrap gap-1 border-b border-parchment-200 mb-8"
    >
      {tabs.map((tab) => {
        const active = activeId === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            aria-controls={`tab-panel-${tab.id}`}
            id={`tab-${tab.id}`}
            onClick={() => navigate(tab.path)}
            className={`-mb-px border-b-2 px-4 py-3.5 text-d-body font-medium transition-colors ${
              active
                ? 'border-primary-600 text-primary-700 shadow-primary-active'
                : 'border-transparent text-ink-500 hover:border-primary-200 hover:text-primary-700 hover:bg-primary-50'
            }`}
          >
            {t(tab.labelKey)}
          </button>
        );
      })}
    </nav>
  );
}
