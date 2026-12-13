import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Eye, Pencil, Trash2, UserPlus, RefreshCw, SearchX, ClipboardCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PageLoader, ErrorBanner, StatusBadge, PriorityBadge, DueDateBadge, EmptyState, Pagination, ConfirmDialog, useDebounced } from './ui';
import { AssignModal, StatusModal } from './ComplaintActions';
import { CATEGORIES, STATUSES, PRIORITIES, formatDate } from '../utils/constants';

// One searchable, filterable complaint table used by all three roles.
// mode: 'citizen' (my complaints) | 'admin' (manage) | 'officer' (assigned)
export default function ComplaintsBrowser({ mode }) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({
    search: '', status: params.get('status') || '', category: '', priority: '', department: '', sort: 'newest', overdue: '',
  });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  // keep the status filter in sync when navigating from dashboard cards
  useEffect(() => {
    setFilters((f) => ({ ...f, status: params.get('status') || '', overdue: params.get('overdue') || '' }));
    setPage(1);
  }, [params]);

  const search = useDebounced(filters.search);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const query = { ...filters, search, page, limit: 10 };
    Object.keys(query).forEach((k) => !query[k] && delete query[k]);
    api
      .get('/complaints', { params: query })
      .then((r) => setResult(r.data))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.category, filters.priority, filters.department, filters.sort, filters.overdue, search, page]);
  useEffect(load, [load]);

  useEffect(() => {
    if (mode === 'admin') api.get('/departments').then((r) => setDepartments(r.data.departments)).catch(() => {});
  }, [mode]);

  const setFilter = (k) => (e) => {
    setFilters({ ...filters, [k]: e.target.value });
    setPage(1);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.delete(`/complaints/${deleting._id}`);
      toast.success('Complaint deleted');
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const done = () => {
    setAssigning(null);
    setUpdating(null);
    load();
  };

  const clear = () => {
    setFilters({ search: '', status: '', category: '', priority: '', department: '', sort: 'newest', overdue: '' });
    setPage(1);
  };
  const hasFilters = filters.search || filters.status || filters.category || filters.priority || filters.department || filters.overdue;

  return (
    <div>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <label htmlFor="f-search" className="sr-only">Search complaints</label>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input id="f-search" className="input pl-9" placeholder="Search by title, ID or location" value={filters.search} onChange={setFilter('search')} />
        </div>
        <div>
          <label htmlFor="f-overdue" className="sr-only">Overdue</label>
          <select id="f-overdue" className="input" value={filters.overdue} onChange={setFilter('overdue')}><option value="">All deadlines</option><option value="true">Overdue</option></select>
        </div>
        <div>
          <label htmlFor="f-status" className="sr-only">Status</label>
          <select id="f-status" className="input" value={filters.status} onChange={setFilter('status')}>
            <option value="">All statuses</option>
            <option value="Pending">Pending (not started)</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-cat" className="sr-only">Category</label>
          <select id="f-cat" className="input" value={filters.category} onChange={setFilter('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-pri" className="sr-only">Priority</label>
          <select id="f-pri" className="input" value={filters.priority} onChange={setFilter('priority')}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-sort" className="sr-only">Sort by</label>
          <select id="f-sort" className="input" value={filters.sort} onChange={setFilter('sort')}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        {mode === 'admin' && (
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="f-dept" className="sr-only">Department</label>
            <select id="f-dept" className="input" value={filters.department} onChange={setFilter('department')}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
        )}
        {hasFilters && (
          <button className="btn btn-ghost btn-sm justify-self-start" onClick={clear}>
            <RefreshCw className="h-3.5 w-3.5" /> Clear filters
          </button>
        )}
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="card overflow-hidden">
        {loading && !result ? (
          <PageLoader skeleton />
        ) : result && result.complaints.length === 0 ? (
          <EmptyState
            icon={hasFilters ? SearchX : ClipboardCheck}
            title={hasFilters ? 'No complaints match these filters' : mode === 'officer' ? 'Nothing assigned to you yet' : 'No complaints yet'}
            message={hasFilters ? 'Try a different search or clear the filters.' : mode === 'citizen' ? 'When you report an issue it will appear here.' : undefined}
            action={mode === 'citizen' && !hasFilters ? <Link to="/citizen/submit" className="btn btn-primary">Submit a complaint</Link> : null}
          />
        ) : (
          result && (
            <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full min-w-[820px]">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="th">Complaint</th>
                    <th className="th">Category</th>
                    {mode === 'admin' && <th className="th">Citizen</th>}
                    {mode !== 'citizen' && <th className="th">{mode === 'admin' ? 'Assigned to' : 'Location'}</th>}
                    <th className="th">Priority</th>
                    <th className="th">Status</th>
                    <th className="th">Date</th>
                    <th className="th">SLA deadline</th>
                    <th className="th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="td max-w-[280px]">
                        <Link to={`/complaints/${c._id}`} className="block truncate font-medium text-navy hover:underline">{c.title}</Link>
                        <div className="text-xs text-slate-500">{c.complaintId}</div>
                      </td>
                      <td className="td text-slate-600">{c.category}</td>
                      {mode === 'admin' && <td className="td text-slate-600">{c.citizen?.name || '—'}</td>}
                      {mode === 'admin' && (
                        <td className="td text-slate-600">
                          {c.department ? <>{c.department.name}<div className="text-xs text-slate-500">{c.officer?.name || 'No officer'}</div></> : <span className="text-slate-400">Unassigned</span>}
                        </td>
                      )}
                      {mode === 'officer' && <td className="td max-w-[200px] truncate text-slate-600">{c.location}</td>}
                      <td className="td"><PriorityBadge priority={c.priority} /></td>
                      <td className="td"><StatusBadge status={c.status} /></td>
                      <td className="td whitespace-nowrap text-slate-600">{formatDate(c.createdAt)}</td>
                      <td className="td"><DueDateBadge dueDate={c.dueDate} status={c.status} /></td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          <Link to={`/complaints/${c._id}`} className="btn btn-ghost btn-sm" aria-label={`View ${c.title}`}><Eye className="h-4 w-4" /></Link>
                          {mode === 'citizen' && c.status === 'Submitted' && (
                            <>
                              <Link to={`/citizen/complaints/${c._id}/edit`} className="btn btn-ghost btn-sm" aria-label={`Edit ${c.title}`}><Pencil className="h-4 w-4" /></Link>
                              <button className="btn btn-danger btn-sm" onClick={() => setDeleting(c)} aria-label={`Delete ${c.title}`}><Trash2 className="h-4 w-4" /></button>
                            </>
                          )}
                          {mode === 'admin' && (
                            <>
                              {!['Resolved', 'Rejected'].includes(c.status) && (
                                <button className="btn btn-ghost btn-sm" onClick={() => setAssigning(c)}><UserPlus className="h-4 w-4" /> Assign</button>
                              )}
                              <button className="btn btn-ghost btn-sm" onClick={() => setUpdating(c)}>Status</button>
                              <button className="btn btn-danger btn-sm" onClick={() => setDeleting(c)} aria-label={`Delete ${c.title}`}><Trash2 className="h-4 w-4" /></button>
                            </>
                          )}
                          {mode === 'officer' && ['Assigned', 'In Progress'].includes(c.status) && (
                            <button className="btn btn-primary btn-sm" onClick={() => setUpdating(c)}>Update</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {result && result.total > 0 && <Pagination page={result.page} pages={result.pages} total={result.total} onChange={setPage} />}
      </div>

      <AssignModal complaint={assigning} onClose={() => setAssigning(null)} onDone={done} />
      <StatusModal complaint={updating} role={mode === 'officer' ? 'officer' : 'admin'} onClose={() => setUpdating(null)} onDone={done} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete complaint?"
        message={deleting ? `“${deleting.title}” (${deleting.complaintId}) and its feedback will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
        loading={busy}
      />
    </div>
  );
}
