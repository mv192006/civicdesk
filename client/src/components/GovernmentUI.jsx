import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import Logo from './Logo';

export function TopBar() {
  return <><div className="gov-stripe" aria-hidden="true" /><div className="gov-topbar"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-sm text-gray-700 sm:px-6">
    <span>An official citizen service portal</span><button type="button" className="min-h-11 rounded px-3 text-gray-700 hover:bg-white" aria-label="Language selection">English ▾</button>
  </div></div></>;
}

export function Header({ user, dashboardPath = '/' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <>
    <header className="border-b border-gray-300 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link to="/" aria-label="CivicDesk home"><Logo /></Link>
        <button type="button" className="btn btn-secondary md:hidden" aria-expanded={menuOpen} aria-controls="public-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close menu' : 'Menu'}</button>
        <nav id="public-navigation" aria-label="Main navigation" className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-2 md:flex md:w-auto md:flex-row md:items-center`}>
          <Link to="/" className="min-h-11 px-3 py-3 text-sm font-medium text-gray-800 hover:underline">Home</Link>
          <a href="/#services" className="min-h-11 px-3 py-3 text-sm font-medium text-gray-800 hover:underline">Services</a>
          <a href="/#how-it-works" className="min-h-11 px-3 py-3 text-sm font-medium text-gray-800 hover:underline">How it works</a>
          <Link to="/track" className="min-h-11 px-3 py-3 text-sm font-medium text-gray-800 hover:underline">Track a complaint</Link>
          <Link to="/transparency" className="min-h-11 px-3 py-3 text-sm font-medium text-gray-800 hover:underline">Transparency</Link>
          {user ? <Link to={dashboardPath} className="btn btn-primary">Go to dashboard</Link> : <>
            <Link to="/login" className="btn btn-secondary">Log in</Link><Link to="/register" className="btn btn-primary">Register</Link>
          </>}
        </nav>
      </div>
    </header>
  </>;
}

export function Footer() {
  return <footer className="border-t border-gray-300 bg-white">
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
      <section><h2 className="mb-3 text-base font-semibold">About CivicDesk</h2><p className="max-w-xs text-sm leading-6 text-gray-700">A citizen service portal to report local issues and follow their progress.</p></section>
      <section><h2 className="mb-3 text-base font-semibold">Quick links</h2><ul className="space-y-2 text-sm"><li><Link to="/register">Submit a complaint</Link></li><li><Link to="/track">Track a complaint</Link></li><li><Link to="/transparency">Transparency dashboard</Link></li><li><a href="/#services">Services</a></li></ul></section>
      <section><h2 className="mb-3 text-base font-semibold">Contact and helpline</h2><p className="text-sm leading-6 text-gray-700">For assistance, contact your local civic service centre or municipal authority.</p></section>
      <section><h2 className="mb-3 text-base font-semibold">Accessibility</h2><p className="text-sm leading-6 text-gray-700">This portal is designed for keyboard access and assistive technologies.</p></section>
    </div>
    <div className="border-t border-gray-300 bg-gray-100"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-sm text-gray-700 sm:flex-row sm:justify-between sm:px-6"><span>© 2026 CivicDesk. All rights reserved.</span><span>Last updated: 30 November 2026</span></div></div>
  </footer>;
}

export function PortalShell({ children, user, dashboardPath }) {
  return <div className="min-h-screen bg-white"><a href="#main-content" className="skip-link">Skip to main content</a><TopBar /><Header user={user} dashboardPath={dashboardPath} /><main id="main-content">{children}</main><Footer /></div>;
}

export function Breadcrumbs({ items }) {
  const { pathname } = useLocation();
  const routeLabels = { citizen: 'Dashboard', admin: 'Administration', officer: 'Dashboard', complaints: 'Complaints', submit: 'Submit a complaint', feedback: 'Feedback', departments: 'Departments', officers: 'Officers', citizens: 'Citizens', profile: 'Profile' };
  const parts = pathname.split('/').filter(Boolean);
  const complaintDetail = parts[0] === 'complaints' && parts.length > 1;
  const citizenComplaintDetail = parts[0] === 'citizen' && parts[1] === 'complaints' && parts.length > 2;
  const complaintEdit = citizenComplaintDetail && parts.at(-1) === 'edit';
  const crumbs = items || (parts[0] === 'citizen' && parts[1] === 'complaints' && parts.length === 2
    ? ['My complaints']
    : complaintDetail || citizenComplaintDetail
    ? ['My complaints', complaintEdit ? 'Edit complaint' : parts[parts.length - 1]]
    : parts.map((part) => routeLabels[part] || (part.length > 20 ? part : part[0]?.toUpperCase() + part.slice(1))));
  return <nav aria-label="Breadcrumb" className="mb-5 text-sm"><ol className="flex flex-wrap items-center gap-2 text-gray-600"><li><Link to="/">Home</Link></li>{crumbs.map((label, i) => <li key={`${label}-${i}`} className="flex items-center gap-2"><span aria-hidden="true">›</span>{i === crumbs.length - 1 ? <span aria-current="page" className="font-medium text-gray-900">{label}</span> : <span>{label}</span>}</li>)}</ol></nav>;
}

export function Alert({ type = 'info', title, children }) {
  const palette = { info: 'border-blue-700 bg-blue-50 text-blue-950', success: 'border-green-700 bg-green-50 text-green-950', warning: 'border-amber-700 bg-amber-50 text-amber-950', error: 'border-red-700 bg-red-50 text-red-950' };
  return <div role={type === 'error' ? 'alert' : 'status'} className={`border-l-4 p-4 ${palette[type] || palette.info}`}><div className="flex gap-3"><span aria-hidden="true" className="font-bold">{type === 'success' ? '✓' : type === 'warning' ? '!' : type === 'error' ? '×' : 'i'}</span><div>{title && <h2 className="font-semibold">{title}</h2>}<div className="text-sm leading-6">{children}</div></div></div></div>;
}

export function PageTitle({ title, subtitle, actions }) {
  return <div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-[30px] font-bold leading-tight">{title}</h1>{subtitle && <p className="mt-2 max-w-3xl text-base text-gray-700">{subtitle}</p>}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>;
}

export function DataTable({ columns, rows = [], loading = false, emptyMessage = 'No records to show' }) {
  return <div className="table-scroll rounded border border-gray-300"><table className="w-full min-w-[640px]"><thead><tr>{columns.map((column) => <th className="th" key={column.key}>{column.label}</th>)}</tr></thead><tbody>{loading ? Array.from({ length: 4 }, (_, row) => <tr key={`loading-${row}`} aria-hidden="true">{columns.map((column) => <td className="td" key={column.key}><span className="block h-4 animate-pulse rounded bg-gray-200" /></td>)}</tr>) : rows.length ? rows.map((row, index) => <tr key={row.id || index}>{columns.map((column) => <td className="td" key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>) : <tr><td className="px-4 py-10 text-center text-sm text-gray-700" colSpan={columns.length}>{emptyMessage}</td></tr>}</tbody></table>{loading && <span className="sr-only" role="status">Loading records</span>}</div>;
}
