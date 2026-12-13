import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg } from '../api/axios';
import { PortalShell } from '../components/GovernmentUI';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../utils/constants';
import { ErrorBanner, PageHeader, PageLoader, StatCard, EmptyState } from '../components/ui';

export default function Transparency() {
  const { user } = useAuth(); const [data, setData] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get('/public/transparency').then((r) => setData(r.data.transparency)).catch((e) => setError(errMsg(e))); }, []);
  return <PortalShell user={user} dashboardPath={user ? homeFor(user.role) : '/login'}><div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><PageHeader title="Transparency dashboard" subtitle="Public service performance and complaint trends." />{error && <ErrorBanner message={error} />}{!data && !error && <PageLoader label="Loading public statistics…" />}{data && <>
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total complaints" value={data.totalComplaints} /><StatCard label="Resolution rate" value={`${data.resolutionRate}%`} tone="bg-emerald-50" /><StatCard label="Average resolution time" value={`${data.averageResolutionDays} days`} tone="bg-amber-50" /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="card p-5"><h2 className="font-semibold">Department leaderboard</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px]"><thead><tr><th className="th">Department</th><th className="th">Resolution rate</th><th className="th">Average days</th><th className="th">Reports</th></tr></thead><tbody className="divide-y">{data.departments.map((d) => <tr key={d.name}><td className="td">{d.name}</td><td className="td">{Number(d.resolutionRate).toFixed(1)}%</td><td className="td">{d.averageResolutionDays == null ? '—' : Number(d.averageResolutionDays).toFixed(1)}</td><td className="td">{d.total}</td></tr>)}</tbody></table>{!data.departments.length && <EmptyState title="No department data yet" />}</div></section>
      <section className="card p-5"><h2 className="font-semibold">Complaints per month</h2><div className="mt-4 h-72">{data.monthly.some((m) => m.count) ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="Complaints" fill="#1D4ED8" /></BarChart></ResponsiveContainer> : <EmptyState title="No monthly data yet" />}</div></section></div>
      <section className="card mt-6 p-5"><h2 className="font-semibold">Complaints by category</h2><div className="mt-4 h-72">{data.categories.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.categories} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="category" width={150} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" name="Complaints" fill="#0B2A5B" /></BarChart></ResponsiveContainer> : <EmptyState title="No category data yet" />}</div></section>
    </>}</div></PortalShell>;
}
