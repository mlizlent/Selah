import { Suspense, lazy, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Home from '@/pages/Home';
import Login from '@/pages/Login';
import ErrorBoundary from '@/components/ErrorBoundary';
import { CardSkeleton } from '@/components/Skeletons';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import AccountModal from '@/components/AccountModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const LazyPrayerHub = lazy(() => import('@/pages/PrayerHub'));
const LazyBible = lazy(() => import('@/pages/Bible'));
const LazyPrayerRequest = lazy(() => import('@/pages/PrayerRequest'));
const LazyNia = lazy(() => import('@/pages/Companion'));
const LazyTestimonies = lazy(() => import('@/pages/Testimonies'));
const LazyWhatsPopping = lazy(() => import('@/pages/WhatsPopping'));
const LazyPlaceholder = lazy(() => import('@/pages/Placeholder'));
const LazyHelp = lazy(() => import('@/pages/Help'));
const LazyMyRequests = lazy(() => import('@/pages/MyRequests'));
const LazySettings = lazy(() => import('@/pages/Settings'));
const LazyWallPage = lazy(() => import('@/pages/WallPage'));
const LazyJournalPage = lazy(() => import('@/pages/JournalPage'));
const LazyPlansPage = lazy(() => import('@/pages/PlansPage'));

const PageErrorFallback = () => {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
        <span className="text-d-headline">⚠️</span>
      </span>
      <h2 className="font-display text-d-title font-semibold text-ink-800">{t('app.errorTitle')}</h2>
      <p className="max-w-sm text-d-body text-ink-500">
        {t('app.errorBody', { page: t('common.refresh') })}
      </p>
      <button
        onClick={() => window.location.reload()}
        className="btn-primary"
      >
        {t('common.refresh')}
      </button>
    </div>
  );
};

function AppContent() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage || i18n.language || 'en';
  }, [i18n.resolvedLanguage, i18n.language]);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Nav user={user} onOpenAccount={() => setShowAccount(true)} />
        <main className="flex-1">
          <Suspense fallback={<div className="py-12"><CardSkeleton /></div>}>
            <ErrorBoundary fallback={<PageErrorFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/prayer" element={<LazyPrayerHub />}>
                  <Route index element={<Navigate to="/prayer/share" replace />} />
                  <Route path="share" element={<LazyPrayerRequest />} />
                  <Route path="mine" element={<ProtectedRoute><LazyMyRequests /></ProtectedRoute>} />
                  <Route path="wall" element={<LazyWallPage />} />
                </Route>
                <Route path="/nia" element={<LazyNia />} />
                <Route path="/testimonies" element={<LazyTestimonies />}>
                  <Route index element={<LazyTestimonies />} />
                  <Route path="share" element={<ProtectedRoute><LazyTestimonies /></ProtectedRoute>} />
                </Route>
                <Route path="/popping" element={<LazyWhatsPopping />}>
                  <Route index element={<Navigate to="/popping/posts" replace />} />
                  <Route path="posts" element={<LazyWhatsPopping />} />
                  <Route path="plans" element={<LazyPlansPage />} />
                  <Route path="plans/:planId" element={<LazyPlansPage />} />
                  <Route path="plans/:planId/day/:dayNumber" element={<LazyPlansPage />} />
                </Route>
                <Route path="/journal" element={<ProtectedRoute><LazyJournalPage /></ProtectedRoute>} />
                <Route path="/journal/new" element={<ProtectedRoute><LazyJournalPage /></ProtectedRoute>} />
                <Route path="/journal/:entryId" element={<ProtectedRoute><LazyJournalPage /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><LazySettings /></ProtectedRoute>} />
                <Route path="/help" element={<LazyHelp />} />
                <Route path="/bible" element={<LazyBible />} />
                <Route path="/login" element={<Login />} />
              </Routes>
            </ErrorBoundary>
          </Suspense>
        </main>
        <Footer />
        <AccountModal open={showAccount} onClose={() => setShowAccount(false)} />
      </div>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
