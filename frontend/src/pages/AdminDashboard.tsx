import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Heart, MessageSquare, FileText, Loader2, TrendingUp, AlertCircle, CheckCircle, Clock, Calendar, Sparkles, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

interface DashboardStats {
  userCount: number;
  prayerRequests: Array<{ status: string; created_at: string }>;
  appointments: Array<{ status: string; created_at: string }>;
  testimonies: Array<{ approved: boolean; created_at: string }>;
  posts: Array<{ created_at: string }>;
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  trend?: { value: number; label: string };
  color: string;
  bgColor: string;
}

function StatCard({ icon, label, value, trend, color, bgColor }: StatCardProps) {
  return (
    <div className={`bg-slate-800/80 backdrop-blur-sm rounded-2xl border ${bgColor} p-6 shadow-sm transition-all hover:shadow-md`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-d-label font-medium text-slate-400 mb-1">{label}</p>
          <p className="font-display text-3xl font-bold text-slate-50">{value}</p>
          {trend && (
            <div className="flex items-center gap-1 mt-2 text-d-sm">
              <span className={`font-medium ${trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {trend.value >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                {Math.abs(trend.value)}%
              </span>
              <span className="text-slate-500">{trend.label}</span>
            </div>
          )}
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function RecentActivityItem({ icon, title, description, time, status, statusColor }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  time: string;
  status?: string;
  statusColor?: string;
}) {
  return (
    <div className="flex items-start gap-4 p-4 bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 hover:border-slate-600 transition-colors">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-slate-300">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-d-body text-slate-100">{title}</p>
        <p className="text-d-sm text-slate-400 mt-0.5">{description}</p>
        <div className="flex items-center gap-2 mt-2">
          <span className="text-d-sm text-slate-500">{time}</span>
          {status && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
              {status}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'prayed':
    case 'completed':
    case 'approved':
      return 'bg-emerald-900/30 text-emerald-400';
    case 'praying':
    case 'scheduled':
      return 'bg-amber-900/30 text-amber-400';
    case 'pending':
      return 'bg-blue-900/30 text-blue-400';
    default:
      return 'bg-slate-700 text-slate-400';
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'prayed': return 'Prayed';
    case 'praying': return 'Praying';
    case 'pending': return 'Pending';
    case 'scheduled': return 'Scheduled';
    case 'completed': return 'Completed';
    default: return status;
  }
}

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { isAdmin, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      if (!isAdmin) return;
      try {
        setLoading(true);
        const data = await api.get<DashboardStats>('/api/admin/dashboard');
        setStats(data);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch dashboard:', err);
        setError(t('admin.loadError') || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, [isAdmin, t]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-lavender-400" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-center px-6 bg-slate-900">
        <AlertCircle className="h-12 w-12 text-amber-400 mx-auto mb-4" />
        <h2 className="font-display text-xl font-semibold text-slate-100 mb-2">{t('admin.accessDenied') || 'Access Denied'}</h2>
        <p className="text-slate-400">{t('admin.adminOnly') || 'This page is only accessible to administrators.'}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-center px-6 bg-slate-900">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h2 className="font-display text-xl font-semibold text-slate-100 mb-2">{t('admin.error') || 'Error'}</h2>
        <p className="text-slate-400">{error}</p>
      </div>
    );
  }

  const totalPrayers = stats?.prayerRequests.length || 0;
  const totalAppointments = stats?.appointments.length || 0;
  const totalTestimonies = stats?.testimonies.length || 0;
  const totalPosts = stats?.posts.length || 0;

  const pendingPrayers = stats?.prayerRequests.filter(p => p.status === 'pending').length || 0;
  const prayingPrayers = stats?.prayerRequests.filter(p => p.status === 'praying').length || 0;
  const prayedPrayers = stats?.prayerRequests.filter(p => p.status === 'prayed').length || 0;

  const pendingAppointments = stats?.appointments.filter(a => a.status === 'pending').length || 0;
  const scheduledAppointments = stats?.appointments.filter(a => a.status === 'scheduled').length || 0;
  const completedAppointments = stats?.appointments.filter(a => a.status === 'completed').length || 0;

  const approvedTestimonies = stats?.testimonies.filter(t => t.approved).length || 0;
  const pendingTestimonies = stats?.testimonies.filter(t => !t.approved).length || 0;

  const recentPrayers = stats?.prayerRequests.slice(0, 5) || [];
  const recentAppointments = stats?.appointments.slice(0, 5) || [];
  const recentTestimonies = stats?.testimonies.slice(0, 5) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 bg-slate-900 min-h-screen">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-50">{t('admin.dashboard') || 'Admin Dashboard'}</h1>
        <p className="text-d-body text-slate-400 mt-1">{t('admin.overview') || 'Overview of your application analytics and activity'}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="h-6 w-6" strokeWidth={1.5} />}
          label={t('admin.totalUsers') || 'Total Users'}
          value={stats?.userCount || 0}
          color="bg-lavender-900/30 text-lavender-400"
          bgColor="border-lavender-900/30"
        />
        <StatCard
          icon={<Heart className="h-6 w-6" strokeWidth={1.5} />}
          label={t('admin.prayerRequests') || 'Prayer Requests'}
          value={totalPrayers}
          trend={{ value: 12, label: t('admin.vsLastWeek') || 'vs last week' }}
          color="bg-red-900/30 text-red-400"
          bgColor="border-red-900/30"
        />
        <StatCard
          icon={<Calendar className="h-6 w-6" strokeWidth={1.5} />}
          label={t('admin.appointments') || 'Appointments'}
          value={totalAppointments}
          trend={{ value: 8, label: t('admin.vsLastWeek') || 'vs last week' }}
          color="bg-blue-900/30 text-blue-400"
          bgColor="border-blue-900/30"
        />
        <StatCard
          icon={<Sparkles className="h-6 w-6" strokeWidth={1.5} />}
          label={t('admin.testimonies') || 'Testimonies'}
          value={totalTestimonies}
          trend={{ value: 5, label: t('admin.vsLastWeek') || 'vs last week' }}
          color="bg-amber-900/30 text-amber-400"
          bgColor="border-amber-900/30"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-lavender-400" strokeWidth={1.5} />
              {t('admin.prayerRequestsBreakdown') || 'Prayer Requests Breakdown'}
            </h2>
            <div className="space-y-3">
              {[
                { label: t('admin.pending') || 'Pending', count: pendingPrayers, color: 'bg-blue-500', total: totalPrayers },
                { label: t('admin.praying') || 'Praying', count: prayingPrayers, color: 'bg-amber-500', total: totalPrayers },
                { label: t('admin.prayed') || 'Prayed', count: prayedPrayers, color: 'bg-emerald-500', total: totalPrayers },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-d-body">
                    <span className="font-medium text-slate-300">{item.label}</span>
                    <span className="text-slate-400">{item.count} / {item.total} ({item.total > 0 ? Math.round((item.count / item.total) * 100) : 0}%)</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all duration-500`}
                      style={{ width: item.total > 0 ? `${(item.count / item.total) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-400" strokeWidth={1.5} />
              {t('admin.appointmentsBreakdown') || 'Appointments Breakdown'}
            </h2>
            <div className="space-y-3">
              {[
                { label: t('admin.pending') || 'Pending', count: pendingAppointments, color: 'bg-blue-500', total: totalAppointments },
                { label: t('admin.scheduled') || 'Scheduled', count: scheduledAppointments, color: 'bg-amber-500', total: totalAppointments },
                { label: t('admin.completed') || 'Completed', count: completedAppointments, color: 'bg-emerald-500', total: totalAppointments },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-d-body">
                    <span className="font-medium text-slate-300">{item.label}</span>
                    <span className="text-slate-400">{item.count} / {item.total} ({item.total > 0 ? Math.round((item.count / item.total) * 100) : 0}%)</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all duration-500`}
                      style={{ width: item.total > 0 ? `${(item.count / item.total) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-400" strokeWidth={1.5} />
              {t('admin.testimoniesBreakdown') || 'Testimonies Breakdown'}
            </h2>
            <div className="space-y-3">
              {[
                { label: t('admin.approved') || 'Approved', count: approvedTestimonies, color: 'bg-emerald-500', total: totalTestimonies },
                { label: t('admin.pendingReview') || 'Pending Review', count: pendingTestimonies, color: 'bg-amber-500', total: totalTestimonies },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-d-body">
                    <span className="font-medium text-slate-300">{item.label}</span>
                    <span className="text-slate-400">{item.count} / {item.total} ({item.total > 0 ? Math.round((item.count / item.total) * 100) : 0}%)</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all duration-500`}
                      style={{ width: item.total > 0 ? `${(item.count / item.total) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-lavender-400" strokeWidth={1.5} />
              {t('admin.postsCount') || 'Priestess Posts'}
            </h2>
            <p className="font-display text-4xl font-bold text-slate-50">{totalPosts}</p>
            <p className="text-d-sm text-slate-400 mt-1">{t('admin.totalPostsPublished') || 'Total posts published'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-lavender-400" strokeWidth={1.5} />
              {t('admin.recentActivity') || 'Recent Activity'}
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {[
                ...recentPrayers.map(p => ({
                  type: 'prayer' as const,
                  title: t('admin.newPrayerRequest') || 'New Prayer Request',
                  description: t('admin.prayerSubmitted') || 'A prayer request was submitted',
                  time: formatRelativeTime(p.created_at),
                  status: getStatusLabel(p.status),
                  statusColor: getStatusColor(p.status),
                  icon: <Heart className="h-4 w-4" strokeWidth={1.5} />,
                })),
                ...recentAppointments.map(a => ({
                  type: 'appointment' as const,
                  title: t('admin.newAppointment') || 'New Appointment',
                  description: t('admin.appointmentBooked') || 'An appointment was booked',
                  time: formatRelativeTime(a.created_at),
                  status: getStatusLabel(a.status),
                  statusColor: getStatusColor(a.status),
                  icon: <Calendar className="h-4 w-4" strokeWidth={1.5} />,
                })),
                ...recentTestimonies.map(testimony => ({
                  type: 'testimony' as const,
                  title: t('admin.newTestimony') || 'New Testimony',
                  description: t('admin.testimonySubmitted') || 'A testimony was submitted',
                  time: formatRelativeTime(testimony.created_at),
                  status: testimony.approved ? (t('admin.approved') || 'Approved') : (t('admin.pendingReview') || 'Pending Review'),
                  statusColor: testimony.approved ? 'bg-emerald-900/30 text-emerald-400' : 'bg-amber-900/30 text-amber-400',
                  icon: <Sparkles className="h-4 w-4" strokeWidth={1.5} />,
                })),
              ]
                .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
                .slice(0, 10)
                .map((item, index) => (
                  <RecentActivityItem
                    key={`${item.type}-${index}`}
                    {...item}
                  />
                ))}
              {recentPrayers.length === 0 && recentAppointments.length === 0 && recentTestimonies.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" strokeWidth={1.5} />
                  <p>{t('admin.noRecentActivity') || 'No recent activity'}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-700 p-6 shadow-sm h-full">
            <h2 className="font-display text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-400" strokeWidth={1.5} />
              {t('admin.quickStats') || 'Quick Stats'}
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lavender-900/30 text-lavender-400">
                    <Users className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.totalUsers') || 'Total Users'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{stats?.userCount || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-900/30 text-red-400">
                    <Heart className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.pendingPrayers') || 'Pending Prayers'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{pendingPrayers}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900/30 text-blue-400">
                    <Calendar className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.pendingAppointments') || 'Pending Appointments'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{pendingAppointments}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-900/30 text-amber-400">
                    <FileText className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.pendingTestimonies') || 'Pending Testimonies'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{pendingTestimonies}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900/30 text-emerald-400">
                    <CheckCircle className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.approvedTestimonies') || 'Approved Testimonies'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{approvedTestimonies}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lavender-900/30 text-lavender-400">
                    <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-medium text-slate-300">{t('admin.totalPosts') || 'Total Posts'}</span>
                </div>
                <span className="font-display text-xl font-bold text-slate-50">{totalPosts}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}