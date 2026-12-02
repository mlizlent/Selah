import { useTranslation } from 'react-i18next';

interface PlaceholderProps {
  titleKey?: string;
  bodyKey?: string;
}

export default function Placeholder({ titleKey = 'placeholder.comingSoon', bodyKey }: PlaceholderProps) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="card flex flex-col items-center gap-3 p-16 text-center">
        <h3 className="font-display text-d-title font-medium text-ink-800">{t(titleKey)}</h3>
        {bodyKey && <p className="max-w-sm text-d-body text-ink-500">{t(bodyKey)}</p>}
      </div>
    </div>
  );
}
