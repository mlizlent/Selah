import { Menu, X, Languages, Heart } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AccountMenu from '@/components/AccountMenu';

const LINKS: { id: string; labelKey: string; path: string }[] = [
  { id: 'home', labelKey: 'nav.home', path: '/' },
  { id: 'request', labelKey: 'nav.request', path: '/prayer' },
  { id: 'companion', labelKey: 'nav.companion', path: '/nia' },
  { id: 'testimonies', labelKey: 'nav.testimonies', path: '/testimonies' },
  { id: 'bible', labelKey: 'nav.bible', path: '/bible' },
  { id: 'whats popping', labelKey: 'nav.whatsPopping', path: '/popping' },
];

const ACCOUNT_PATHS = ['/journal', '/settings'];

interface NavProps {
  user: { email?: string } | null;
  onOpenAccount: () => void;
}

export default function Nav({ user, onOpenAccount }: NavProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { signOut, username } = useAuth();
  const currentLang = i18n.resolvedLanguage || i18n.language || 'en';
  const drawerRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLButtonElement>(null);

  const isAccountPath = ACCOUNT_PATHS.some((path) => location.pathname.startsWith(path));
  const [accountOpen, setAccountOpen] = useState(isAccountPath);

  useEffect(() => {
    if (isAccountPath) {
      setAccountOpen(true);
    }
  }, [isAccountPath]);

  const toggleLanguage = () => {
    void i18n.changeLanguage(currentLang.startsWith('sw') ? 'en' : 'sw');
    setOpen(false);
  };

  const go = (path: string) => {
    navigate(path);
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDrawerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();
  }, [open]);

  const activePath = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Drawer toggle - fixed top-left */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed top-4 left-4 z-50 rounded-lg border border-parchment-200 bg-parchment-50/95 p-2.5 text-ink-800 shadow-sm backdrop-blur-sm transition-colors hover:bg-primary-50 hover:text-primary-700"
        aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
        aria-expanded={open}
        aria-controls="sidebar-drawer"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Language toggle - fixed top-right */}
      <button
        onClick={toggleLanguage}
        className="fixed top-4 right-4 z-50 inline-flex items-center gap-2 rounded-lg border border-parchment-200 bg-parchment-50/95 px-3 py-2 text-d-label font-medium text-ink-800 shadow-sm backdrop-blur-sm transition-colors hover:bg-primary-50 hover:text-primary-700"
        aria-label={currentLang.startsWith('sw') ? t('language.toggleToEn') : t('language.toggleToSw')}
      >
        <Languages className="h-4 w-4" />
        {currentLang.startsWith('sw') ? 'EN' : 'SW'}
      </button>

      {/* Visible-on-mobile help link - one tap, no menu */}
      <a
        href="/help"
        onClick={(e) => {
          e.preventDefault();
          navigate('/help');
          setOpen(false);
        }}
        className="fixed top-14 right-4 z-50 md:hidden text-d-label font-medium text-primary-600 underline underline-offset-4 transition-colors hover:text-primary-700"
      >
        {t('footer.needHelp')}
      </a>

      {/* Overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-ink-950/20 backdrop-blur-sm transition-opacity"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar drawer */}
      <aside
        id="sidebar-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal={open}
        aria-label={t('nav.ariaLabel')}
        tabIndex={-1}
        onKeyDown={handleDrawerKeyDown}
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-parchment-200 bg-parchment-50 shadow-xl transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2.5 px-6 py-6">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-700 text-parchment-50 shadow-sm">
              <Heart className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <span className="font-display text-d-headline font-semibold tracking-wide text-ink-900">{t('common.appName')}</span>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {LINKS.map((link) => (
              <button
                key={link.id}
                ref={link.id === LINKS[0].id ? firstLinkRef : undefined}
                onClick={() => go(link.path)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-d-body font-medium transition-all ${
                  activePath(link.path)
                    ? 'bg-primary-100 text-primary-700 shadow-primary-active'
                    : 'text-ink-700 hover:bg-primary-50/70 hover:text-primary-700'
                }`}
              >
                {t(link.labelKey)}
              </button>
            ))}

            <AccountMenu
              user={user}
              username={username}
              expanded={accountOpen}
              onToggle={() => setAccountOpen((prev) => !prev)}
              activePath={activePath}
              onNavigate={go}
              onOpenAccount={() => {
                onOpenAccount();
                setOpen(false);
              }}
              onSignOut={() => {
                void signOut();
                setOpen(false);
              }}
            />
          </nav>

          <div className="border-t border-parchment-200 p-4">
            <button
              onClick={toggleLanguage}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-parchment-200 bg-parchment-50 px-3 py-2 text-d-label font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
            >
              <Languages className="h-4 w-4" />
              {currentLang.startsWith('sw') ? t('language.en') : t('language.sw')}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
