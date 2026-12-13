import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FilePlus2, ListChecks, MessageSquareText, UserCircle, Building2, UserCog, Users,
  ClipboardList, LogOut, Menu, X, Map,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { Breadcrumbs, Footer, TopBar } from './GovernmentUI';

const NAV = {
  citizen: [
    { to: '/citizen', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/citizen/submit', label: 'Submit complaint', icon: FilePlus2 },
    { to: '/citizen/complaints', label: 'My complaints', icon: ListChecks },
    { to: '/citizen/feedback', label: 'Feedback', icon: MessageSquareText },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'Complaints', icon: ListChecks },
    { to: '/admin/map', label: 'Complaints map', icon: Map },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/officers', label: 'Officers', icon: UserCog },
    { to: '/admin/citizens', label: 'Citizens', icon: Users },
    { to: '/admin/feedback', label: 'Feedback', icon: MessageSquareText },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
  officer: [
    { to: '/officer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/officer/complaints', label: 'Assigned complaints', icon: ClipboardList },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV[user.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col border-r border-white/10 bg-navy text-slate-200">
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/" aria-label="CivicDesk home">
          <Logo light />
        </Link>
        <button className="btn btn-ghost min-h-11 px-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1 px-3">
        <p className="mb-2 px-3 pt-2 text-sm font-semibold text-slate-300">Service menu</p>
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'border-l-4 border-amber-400 bg-white/10 text-white' : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 min-w-0">
          <div className="truncate text-sm font-semibold text-white">{user.name}</div>
          <div className="truncate text-xs capitalize text-slate-400">{user.role}</div>
        </div>
        <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white">
          <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-slate-900/50" onClick={() => setOpen(false)} aria-label="Close navigation menu" />
          <aside role="dialog" aria-modal="true" aria-label="Dashboard navigation" className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}
      <TopBar />
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-300 bg-white px-4 py-3">
        <button onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" aria-label="Open menu" className="btn btn-secondary lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden lg:block"><span className="text-sm text-gray-600">CivicDesk service portal</span></div>
        <div className="ml-auto flex items-center gap-3"><div className="text-right"><div className="text-sm font-semibold text-gray-900">{user.name}</div><span className="text-xs capitalize text-gray-600">{user.role}</span></div><button onClick={handleLogout} className="btn btn-secondary">Log out</button></div>
      </header>
      <main id="main-content" className="mx-auto min-h-[70vh] max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Breadcrumbs /><Outlet />
      </main>
      <Footer />
    </div>
  );
}
