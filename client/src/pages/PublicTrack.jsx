import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PortalShell } from '../components/GovernmentUI';
import { useAuth } from '../context/AuthContext';
import { PageHeader, PageLoader, ErrorBanner, StatusBadge, EmptyState } from '../components/ui';
import { formatDateTime, homeFor } from '../utils/constants';

export default function PublicTrack() {
  const { user } = useAuth(); const [params] = useSearchParams();
  const [id, setId] = useState(params.get('id') || ''); const [result, setResult] = useState(null); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const search = async (e) => { e.preventDefault(); setLoading(true); setError(''); setResult(null); try { const { data } = await api.get(`/public/track/${encodeURIComponent(id.trim())}`); setResult(data.complaint); } catch (err) { setError(errMsg(err)); toast.error(errMsg(err)); } finally { setLoading(false); } };
  return <PortalShell user={user} dashboardPath={user ? homeFor(user.role) : '/login'}><div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><PageHeader title="Track a complaint" subtitle="Enter the ID shown when the complaint was submitted to see its current status and history." />
    <form onSubmit={search} className="card flex flex-col gap-3 p-5 sm:flex-row"><label className="sr-only" htmlFor="track-id">Complaint ID</label><input id="track-id" className="input flex-1" value={id} onChange={(e) => setId(e.target.value)} placeholder="CD-2026-00012" required /><button className="btn btn-primary" disabled={loading}>{loading ? 'Searching…' : 'Track complaint'}</button></form>
    {error && <div className="mt-4"><ErrorBanner message={error} /></div>}{loading && <PageLoader label="Finding complaint…" />}
    {result && <section className="card mt-6 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{result.complaintId} · {result.category}</p><h2 className="mt-1 text-xl font-bold">Complaint status</h2></div><StatusBadge status={result.status} /></div><dl className="mt-4 grid gap-3 border-b border-slate-200 pb-4 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Submitted</dt><dd>{formatDateTime(result.createdAt)}</dd></div><div><dt className="text-xs text-slate-500">Department</dt><dd>{result.departmentName || 'Not assigned yet'}</dd></div></dl><h3 className="mb-4 mt-5 font-semibold">Status timeline</h3>{result.history.length ? <ol className="space-y-4 border-l-2 border-slate-200 pl-5">{result.history.map((h, i) => <li key={`${h.status}-${i}`} className="relative"><span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" /><div className="font-medium">{h.status}</div><div className="text-sm text-slate-500">{formatDateTime(h.at)}</div></li>)}</ol> : <EmptyState title="No status updates yet" />}</section>}
    <p className="mt-5 text-sm text-slate-600">Need to manage your complaint? <Link className="text-brand-700 underline" to={user ? homeFor(user.role) : '/login'}>Sign in</Link>.</p></div></PortalShell>;
}
