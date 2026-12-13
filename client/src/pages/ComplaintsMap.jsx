import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/axios';
import ComplaintMap from '../components/ComplaintMap';
import { CATEGORIES, STATUSES } from '../utils/constants';
import { EmptyState, ErrorBanner, PageHeader, PageLoader } from '../components/ui';

export default function ComplaintsMap() {
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [complaints, setComplaints] = useState([]);
  const [counts, setCounts] = useState({ totalComplaints: 0, withoutCoordinates: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    setLoading(true); setError('');
    api.get('/complaints/map', { params: filters }).then((r) => { setComplaints(r.data.complaints); setCounts(r.data); }).catch((e) => setError(errMsg(e))).finally(() => setLoading(false));
  }, [filters]);
  return <>
    <PageHeader title="Complaints map" subtitle="Explore reported issues across Pimpri-Chinchwad. Markers are grouped when reports are close together." />
    <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Category<select className="input mt-1" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="text-sm font-medium">Status<select className="input mt-1" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
    </div>
    <ErrorBanner message={error} />
    <p className="mb-2 text-sm text-slate-600">Showing {complaints.length} of {counts.totalComplaints} complaints. {counts.withoutCoordinates} have no map location.</p>
    {loading ? <PageLoader label="Loading complaints map…" /> : complaints.length ? <section className="card overflow-hidden p-2"><ComplaintMap complaints={complaints} /></section> : <section className="card"><EmptyState title="No mapped complaints match these filters" message="Reports without a pin remain available in the complaints list." /></section>}
  </>;
}
