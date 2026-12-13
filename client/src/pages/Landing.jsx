import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Construction, Droplets, Trash2, Lightbulb, Waves, Building, FilePlus2, Search, CheckCircle2, ClipboardCheck, MapPin } from 'lucide-react';
import api from '../api/axios';
import { PortalShell } from '../components/GovernmentUI';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../utils/constants';

const ISSUES = [
  { icon: Construction, name: 'Roads and potholes', text: 'Report damaged roads, unsafe crossings and missing covers.' },
  { icon: Droplets, name: 'Water supply', text: 'Report low pressure, interruptions and leaking pipelines.' },
  { icon: Trash2, name: 'Waste collection', text: 'Report missed pickups, overflowing bins and illegal dumping.' },
  { icon: Lightbulb, name: 'Street lighting', text: 'Report dark streets, damaged poles and faulty lights.' },
  { icon: Waves, name: 'Drainage and sanitation', text: 'Report blocked drains, sewage overflow and open manholes.' },
  { icon: Building, name: 'Public property', text: 'Report damage to parks, footpaths and public facilities.' },
];

export default function Landing() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/public/stats').then((r) => setStats(r.data.stats)).catch(() => {}); }, []);
  const n = (v) => (v === undefined || v === null ? '—' : v.toLocaleString('en-IN'));
  const rate = stats && stats.total ? `${Math.round((stats.resolved / stats.total) * 100)}%` : '—';
  const dashboard = user ? homeFor(user.role) : '/login';

  return <PortalShell user={user} dashboardPath={dashboard}>
    <section className="border-b border-gray-300 bg-gray-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-16">
        <div>
          <p className="mb-3 text-sm font-semibold text-brand-700">Citizen services · Grievance redressal</p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight text-navy sm:text-[44px]">Report a civic issue. Follow it to resolution.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-700">Submit a local service complaint and receive clear updates from the responsible department.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to={user ? '/citizen/submit' : '/register'} className="btn btn-primary min-h-12 px-6 text-base"><FilePlus2 className="h-5 w-5" aria-hidden="true" />Submit a complaint</Link>
            <a href="#track" className="btn btn-secondary min-h-12 px-6 text-base"><Search className="h-5 w-5" aria-hidden="true" />Track a complaint</a>
          </div>
        </div>
        <section id="track" className="card border-t-4 border-t-amber-500 p-6" aria-labelledby="track-title">
          <h2 id="track-title" className="text-xl font-semibold">Track your complaint</h2>
          <p className="mt-2 text-sm leading-6 text-gray-700">Enter the complaint ID you received after submitting a report.</p>
          <form action="/track" method="get" className="mt-4 space-y-3">
            <label htmlFor="complaint-id" className="block text-sm font-semibold text-gray-800">Complaint ID</label>
            <input id="complaint-id" name="id" className="input" placeholder="For example, CD-2026-00012" />
            <button className="btn btn-primary w-full"><Search className="h-4 w-4" aria-hidden="true" />Track complaint</button>
          </form>
          <Link to="/transparency" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">View the transparency dashboard</Link>
        </section>
      </div>
    </section>

    <section aria-label="Platform statistics" className="border-b border-gray-300 bg-white">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-gray-300 px-4 py-6 sm:px-6 lg:grid-cols-4">
        {[['Complaints filed', n(stats?.total)], ['Resolved', n(stats?.resolved)], ['Resolution rate', rate], ['Registered citizens', n(stats?.citizens)]].map(([label, value]) => <div key={label} className="px-4 py-2 first:pl-0"><dd className="text-3xl font-bold text-navy">{value}</dd><dt className="mt-1 text-sm text-gray-700">{label}</dt></div>)}
      </dl>
    </section>

    <section id="services" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
      <h2 className="text-2xl font-bold">Services</h2><p className="mt-2 max-w-2xl leading-7 text-gray-700">Choose the service area that best describes the issue you need to report.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ISSUES.map(({ icon: Icon, name, text }) => <article key={name} className="card flex gap-4 p-5"><Icon className="mt-1 h-6 w-6 shrink-0 text-brand-700" aria-hidden="true" /><div><h3 className="font-semibold">{name}</h3><p className="mt-1 text-sm leading-6 text-gray-700">{text}</p></div></article>)}
      </div>
    </section>

    <section id="how-it-works" className="border-y border-gray-300 bg-gray-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14"><h2 className="text-2xl font-bold">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[[FilePlus2, 'Submit a complaint', 'Describe the issue, add its location and attach a photo if available.'], [ClipboardCheck, 'Follow the progress', 'The service team reviews your report and routes it to the responsible department.'], [CheckCircle2, 'Review the resolution', 'Check the update and share feedback after the issue has been resolved.']].map(([Icon, title, text], i) => <li key={title} className="card p-5"><div className="mb-3 flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center border border-brand-700 text-sm font-bold text-brand-700">{i + 1}</span><Icon className="h-5 w-5 text-brand-700" aria-hidden="true" /></div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-gray-700">{text}</p></li>)}
        </ol>
      </div>
    </section>

    <section className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div><h2 className="text-2xl font-bold">A clear process for every report</h2><p className="mt-3 max-w-xl leading-7 text-gray-700">Citizens, service officers and administrators use one shared record to keep each complaint moving and make its status visible.</p></div>
      <aside className="border-l-4 border-amber-500 bg-amber-50 p-5" aria-labelledby="notice-title"><h2 id="notice-title" className="text-lg font-semibold">Service notice</h2><p className="mt-2 text-sm leading-6 text-gray-800">Include a nearby landmark and clear details when reporting an issue. This helps the responsible team locate it and respond.</p><div className="mt-3 flex items-center gap-2 text-sm text-gray-700"><MapPin className="h-4 w-4" aria-hidden="true" />Your complaint information is available in your account.</div></aside>
    </section>
  </PortalShell>;
}
