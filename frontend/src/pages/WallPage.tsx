import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, AlertTriangle, Flag, EyeOff, RefreshCw, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { wallService, type WallPost } from '@/services/wall';
import { prayerThemeLabel, PRAYER_THEMES } from '@/services/burdens';

export default function WallPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [themeFilter, setThemeFilter] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await wallService.list({ theme: themeFilter || undefined, page: 1, pageSize: 50 });
      setPosts(res.items);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [themeFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePray = async (post: WallPost) => {
    try {
      const updated = await wallService.togglePray(post.id);
      setPosts((current) =>
        current.map((p) =>
          p.id === post.id ? { ...p, userHasPrayed: updated.prayed, prayedCount: updated.count } : p
        )
      );
    } catch {
      // silent
    }
  };

  const handleShare = () => navigate('/prayer/share');

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8 pb-24">
      <div className="mb-10 text-center">
        <p className="eyebrow mb-3">{t('wall.badge') || 'Prayer wall'}</p>
        <h1 className="font-display text-d-headline font-medium text-ink-800 sm:text-d-display">
          {t('wall.title') || 'Prayer Wall'}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-500">
          {t('wall.subtitle') || 'Pray for others. Be prayed for.'}
        </p>
        <button onClick={handleShare} className="btn-primary mt-8">
          <Plus className="h-4 w-4" /> {t('wall.share') || 'Share a prayer'}
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-8">
        <button
          onClick={() => setThemeFilter('')}
          className={`rounded-full border px-4 py-2 text-d-label font-medium transition-colors ${!themeFilter ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-parchment-200 bg-parchment-50 text-ink-700'}`}
        >
          {t('wall.allThemes') || 'All themes'}
        </button>
        {PRAYER_THEMES.map((theme) => (
          <button
            key={theme.value}
            onClick={() => setThemeFilter(theme.value)}
            className={`rounded-full border px-4 py-2 text-d-label font-medium transition-colors ${themeFilter === theme.value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-parchment-200 bg-parchment-50 text-ink-700'}`}
          >
            {prayerThemeLabel(theme.value)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-64 p-6 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center sm:p-16">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-500">
            <span className="text-[32px]">&#x1F64F;</span>
          </span>
          <h3 className="font-display text-d-title font-medium text-ink-700">
            {t('wall.emptyTitle') || 'No prayers yet'}
          </h3>
          <p className="max-w-sm text-d-body text-ink-500">
            {t('wall.emptyBody') || 'Be the first to share a prayer on the wall.'}
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {posts.map((post) => (
            <WallCard key={post.id} post={post} onPray={handlePray} />
          ))}
        </div>
      )}
    </div>
  );
}

function WallCard({ post, onPray }: { post: WallPost; onPray: (post: WallPost) => void }) {
  const { t } = useTranslation();
  return (
    <div className="card p-6 break-inside-avoid">
      <div className="flex items-center justify-between mb-3">
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          post.theme === 'anxiety' ? 'bg-amber-100 text-amber-700' :
          post.theme === 'grief' ? 'bg-amber-100 text-amber-700' :
          post.theme === 'health' ? 'bg-emerald-100 text-emerald-700' :
          post.theme === 'family' ? 'bg-blue-100 text-blue-700' :
          post.theme === 'finances' ? 'bg-amber-100 text-amber-700' :
          post.theme === 'faith' ? 'bg-primary-100 text-primary-700' :
          'bg-parchment-200 text-ink-500'
        }`}>
          {prayerThemeLabel(post.theme)}
        </span>
        {post.answered && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
            <span className="text-[10px]">&#x2705;</span> {t('wall.answered') || 'Answered'}
          </span>
        )}
      </div>
      <p className="text-d-body leading-relaxed text-ink-700 mb-4 line-clamp-3">{post.excerpt}</p>
      <div className="flex items-center justify-between text-d-label text-ink-500">
        <div className="flex items-center gap-2">
          {post.anonymous ? (
            <span className="text-ink-400">{t('wall.anonymous') || 'Anonymous'}</span>
          ) : null}
          <span>
            {new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-ink-400">{post.prayedCount}</span>
          <button
            onClick={() => onPray(post)}
            disabled={post.userHasPrayed}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-d-label font-medium transition-colors ${
              post.userHasPrayed
                ? 'border-primary-200 bg-primary-50 text-primary-600 cursor-default'
                : 'border-primary-500 bg-primary-50 text-primary-700 hover:bg-primary-600 hover:text-parchment-50'
            }`}
          >
            <span className="h-3 w-3 text-[10px]">{post.userHasPrayed ? '&#x2705;' : '&#x1F64F;'}
            </span>
            {t(post.userHasPrayed ? 'wall.prayed' : 'wall.pray') || (post.userHasPrayed ? 'Prayed' : 'Pray')}
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={() => wallService.report(post.id, { reason: 'inappropriate' })}
          className="p-2 rounded-lg text-ink-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          title={t('wall.report') || 'Report'}
        >
          <Flag className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <button
          onClick={() => wallService.hide(post.id)}
          className="p-2 rounded-lg text-ink-400 hover:text-ink-600 hover:bg-parchment-100 transition-colors"
          title={t('wall.hide') || 'Hide'}
        >
          <EyeOff className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
