import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Clock, Loader, CheckCircle2, XCircle, Users, UserCog, Building2, Star, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import api, { errMsg } from '../api/axios';
import { PageLoader, ErrorBanner, StatCard, StatusBadge, EmptyState } from './ui';
import { formatDate } from '../utils/constants';

const PIE_COLORS = ['#1D4ED8', '#0B2A5B', '#60A5FA', '#15803D', '#B45309', '#B91C1C', '#64748B'];

// Shared dashboard body for citizen, admin and officer. `role` decides which links and extras appear.
export default function DashboardView({ role }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.get('/complaints/stats').then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return <PageLoader label="Loading dashboard…" />;

  const { stats, recent } = data;
  const list = `/${role}/complaints`;
  const cards = [
    { label: 'Total complaints', value: stats.total, icon: FileText, to: list, tone: 'bg-brand-50 text-brand-700' },
    { label: 'Pending', value: stats.pending, icon: Clock, to: `${list}?status=Pending`, tone: 'bg-amber-50 text-amber-700' },
    { label: 'In progress', value: stats.inProgress, icon: Loader, to: `${list}?status=In Progress`, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, to: `${list}?status=Resolved`, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Rejected', value: stats.rejected, icon: XCircle, to: `${list}?status=Rejected`, tone: 'bg-red-50 text-red-700' },
  ];
  if (['admin', 'officer'].includes(role)) cards.push({ label: 'Overdue', value: stats.overdue || 0, icon: AlertTriangle, to: `${list}?overdue=true`, tone: 'bg-red-50 text-red-700' });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {cards.map(({ to, ...c }) => (
          <Link key={c.label} to={to} className="rounded-lg">
            <StatCard {...c} />
          </Link>
        ))}
      </div>

      {role === 'admin' && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Users} label="Registered citizens" value={stats.citizens} />
          <StatCard icon={UserCog} label="Officers" value={stats.officers} />
          <StatCard icon={Building2} label="Departments" value={stats.departments} />
          <StatCard icon={Star} label={`Average rating (${stats.ratingCount})`} value={stats.avgRating ? `${stats.avgRating} / 5` : '—'} tone="bg-amber-50 text-amber-700" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3" aria-label="Monthly complaints">
          <h2 className="font-semibold">Monthly complaints</h2>
          <p className="mb-4 text-sm text-slate-500">Received and resolved over the last six months</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="total" name="Received" fill="#1D4ED8" />
                <Bar dataKey="resolved" name="Resolved" fill="#15803D" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5 lg:col-span-2" aria-label="Complaints by category">
          <h2 className="font-semibold">By category</h2>
          <p className="mb-2 text-sm text-slate-500">Where complaints come from</p>
          {stats.byCategory.length === 0 ? (
            <EmptyState title="No data yet" message="Categories will appear once complaints are submitted." />
          ) : (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.byCategory} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={2}>
                      {stats.byCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {stats.byCategory.map((c, i) => (
                  <li key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} aria-hidden="true" />
                      {c.name}
                    </span>
                    <span className="font-semibold">{c.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="card" aria-label="Recent complaints">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold">Recent complaints</h2>
          <Link to={list} className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState title="No complaints yet" message={role === 'citizen' ? 'Report a civic issue and track it here.' : 'Complaints will show up here.'} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((c) => (
              <li key={c._id}>
                <Link to={`/complaints/${c._id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{c.title}</div>
                    <div className="text-xs text-slate-500">{c.complaintId} · {c.category} · {formatDate(c.createdAt)}</div>
                  </div>
                  <StatusBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
