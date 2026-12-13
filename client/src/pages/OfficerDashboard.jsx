import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import DashboardView from '../components/DashboardView';
import { StatusModal } from '../components/ComplaintActions';
import { PageHeader, StatusBadge, PriorityBadge, EmptyState, ErrorBanner } from '../components/ui';
import { CheckCircle2 } from 'lucide-react';
import api, { errMsg } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/constants';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const [active, setActive] = useState(null);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(null);
  const [version, setVersion] = useState(0);

  const load = useCallback(() => {
    api
      .get('/complaints', { params: { limit: 100 } })
      .then((r) => setActive(r.data.complaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status))))
      .catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(load, [load, version]);

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle={`${user.designation || 'Officer'}${user.department?.name ? ` · ${user.department.name}` : ''}`} />
      <section className="card mb-6" aria-label="Needs your action">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold">Needs your action</h2>
          <p className="text-sm text-slate-500">Assigned and in-progress complaints</p>
        </div>
        <div className="p-0">
          <ErrorBanner message={error} />
          {active && active.length === 0 && <EmptyState icon={CheckCircle2} title="You're all caught up" message="New assignments will appear here." />}
          <ul className="divide-y divide-slate-100">
            {(active || []).map((c) => (
              <li key={c._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link to={`/complaints/${c._id}`} className="block truncate font-medium text-navy hover:underline">{c.title}</Link>
                  <div className="text-xs text-slate-500">{c.complaintId} · {c.location} · {formatDate(c.createdAt)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                  <button className="btn btn-primary btn-sm" onClick={() => setUpdating(c)}>Update</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <DashboardView key={version} role="officer" />
      <StatusModal complaint={updating} role="officer" onClose={() => setUpdating(null)} onDone={() => { setUpdating(null); setVersion((v) => v + 1); }} />
    </>
  );
}
