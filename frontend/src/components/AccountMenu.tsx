import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, MessageCircle, Mail, Settings, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';

interface AccountMenuItem {
  labelKey: string;
  path?: string;
  action?: 'signout';
  icon: React.ComponentType<{ className?: string }>;
}

const MENU_ITEMS: AccountMenuItem[] = [
  { labelKey: 'account.myJournal', path: '/journal', icon: MessageCircle },
  { labelKey: 'account.myRequests', path: '/prayer/mine', icon: Mail },
  { labelKey: 'account.settings', path: '/settings', icon: Settings },
  { labelKey: 'account.help', path: '/help', icon: HelpCircle },
  { labelKey: 'account.signOut', action: 'signout', icon: LogOut },
];

interface AccountMenuProps {
  open: boolean;
  onClose: () => void;
}

export default function AccountMenu({ open, onClose }: AccountMenuProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

    const handleSelect = useCallback(
      (item: AccountMenuItem) => {
        if (item.action === 'signout') {
          void signOut().then(() => onClose());
          return;
        }
      if (item.path) {
        navigate(item.path);
      }
      onClose();
    },
    [navigate, signOut, onClose],
  );

  useEffect(() => {
    if (!open) {
      setFocusIndex(null);
      return;
    }
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (items?.[0]) {
      items[0].focus();
      setFocusIndex(0);
    }
  }, [open]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      if (!items?.length) return;
      const idx = focusIndex ?? 0;
      let next: number | undefined;
      if (e.key === 'ArrowDown' || e.key === 'Tab') {
        e.preventDefault();
        next = (idx + 1) % items.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        next = (idx - 1 + items.length) % items.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        next = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        next = items.length - 1;
      } else if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (next !== undefined && next !== idx) {
        setFocusIndex(next);
        items[next]?.focus();
      }
    },
    [focusIndex, onClose],
  );

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const anchor = document.querySelector('[aria-controls="account-menu"]');
      const menu = menuRef.current;
      if (anchor?.contains(e.target as Node) || menu?.contains(e.target as Node)) return;
      onClose();
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed top-[60px] right-0 z-60 mt-1 w-48">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={menuRef}
        role="menu"
        aria-orientation="vertical"
        className="relative w-full rounded-2xl border border-parchment-200 bg-parchment-50 p-2 shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.labelKey}
              role="menuitem"
              onClick={() => handleSelect(item)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-d-body text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:bg-primary-50 focus-visible:text-primary-700 focus-visible:outline-none"
            >
              <Icon className="h-5 w-5" />
              <span>{t(item.labelKey)}</span>
              {item.action === 'signout' && (
                <span className="ml-auto text-d-label text-ink-400">{t('account.signOutHint') || 'Signs you out'}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
