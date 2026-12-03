import { useTranslation } from 'react-i18next';

interface AccountLinkItem {
  labelKey: string;
  path: string;
}

const ACCOUNT_ITEMS: AccountLinkItem[] = [
  { labelKey: 'account.myJournal', path: '/journal' },
  { labelKey: 'account.settings', path: '/settings' },
];

interface AccountMenuProps {
  user: { email?: string } | null;
  username: string | null;
  expanded: boolean;
  onToggle: () => void;
  activePath: (path: string) => boolean;
  onNavigate: (path: string) => void;
  onOpenAccount: () => void;
  onSignOut: () => void;
}

/** Expandable account section rendered inside the left navigation drawer. */
export default function AccountMenu({
  user,
  username,
  expanded,
  onToggle,
  activePath,
  onNavigate,
  onOpenAccount,
  onSignOut,
}: AccountMenuProps) {
  const { t } = useTranslation();
  const hasActiveChild = ACCOUNT_ITEMS.some((item) => activePath(item.path));
  const subtitle = user ? username || user.email : t('nav.logInSignUp');

  return (
    <div className="mt-3 border-t border-parchment-200 pt-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="sidebar-account-menu"
        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-d-body font-medium transition-all ${
          !expanded && hasActiveChild
            ? 'bg-primary-100 text-primary-700 shadow-primary-active'
            : 'text-ink-700 hover:bg-primary-50/70 hover:text-primary-700'
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="block leading-tight">{t('account.title')}</span>
          {subtitle && (
            <span className="block truncate text-d-label font-normal text-ink-500">
              {subtitle}
            </span>
          )}
        </span>
        <span className="text-d-label text-ink-400">{expanded ? '−' : '+'}</span>
      </button>

      {expanded && (
        <div id="sidebar-account-menu" className="mt-1 space-y-1 pl-3">
          {ACCOUNT_ITEMS.map((item) => (
            <button
              key={item.labelKey}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-d-body font-medium transition-all ${
                activePath(item.path)
                  ? 'bg-primary-100 text-primary-700 shadow-primary-active'
                  : 'text-ink-700 hover:bg-primary-50/70 hover:text-primary-700'
              }`}
            >
              <span>{t(item.labelKey)}</span>
            </button>
          ))}

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-d-body font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <span>{t('account.signOut')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccount}
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-d-body font-medium text-primary-700 transition-colors hover:bg-primary-50/70"
            >
              <span>{t('nav.logInSignUp')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
