export const CATEGORIES = [
  'Potholes & Roads',
  'Water Supply',
  'Garbage Collection',
  'Streetlights',
  'Drainage & Sanitation',
  'Public Property Damage',
  'Other',
];
export const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

// Full class names are written out so Tailwind can detect them.
export const STATUS_STYLES = {
  Submitted: { badge: 'bg-slate-100 text-slate-700', dot: 'bg-slate-400' },
  'Under Review': { badge: 'bg-amber-50 text-amber-900', dot: 'bg-amber-700' },
  Assigned: { badge: 'bg-amber-50 text-amber-900', dot: 'bg-amber-700' },
  'In Progress': { badge: 'bg-sky-50 text-sky-900', dot: 'bg-sky-700' },
  Resolved: { badge: 'bg-emerald-50 text-emerald-900', dot: 'bg-emerald-700' },
  Rejected: { badge: 'bg-red-50 text-red-900', dot: 'bg-red-700' },
};
export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-amber-50 text-amber-800',
  High: 'bg-red-50 text-red-700',
};

export const homeFor = (role) => (role === 'admin' ? '/admin' : role === 'officer' ? '/officer' : '/citizen');

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

// Uploaded images are either full Cloudinary URLs or relative /uploads/... paths served by Express
export const imgUrl = (u) => (!u ? '' : u.startsWith('http') ? u : `${import.meta.env.VITE_SERVER_URL || ''}${u}`);
