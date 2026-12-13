import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, UserCog, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PageHeader, PageLoader, ErrorBanner, EmptyState, Modal, Field, Spinner, ConfirmDialog, useDebounced } from '../components/ui';

const empty = { name: '', email: '', password: '', phone: '', department: '', designation: '', isActive: true };

export default function ManageOfficers() {
  const [items, setItems] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({ search: '', department: '' });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const search = useDebounced(filters.search);

  const load = useCallback(() => {
    setError('');
    const params = {};
    if (search) params.search = search;
    if (filters.department) params.department = filters.department;
    api.get('/officers', { params }).then((r) => setItems(r.data.officers)).catch((e) => setError(errMsg(e)));
  }, [search, filters.department]);
  useEffect(load, [load]);
  useEffect(() => { api.get('/departments').then((r) => setDepartments(r.data.departments)).catch(() => {}); }, []);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/officers/${deleting._id}`);
      toast.success('Officer removed');
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Officers" subtitle="Register and manage the officers who resolve complaints." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add officer</button>} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <label htmlFor="o-search" className="sr-only">Search officers</label>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input id="o-search" className="input pl-9" placeholder="Search by name, email or designation" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div>
          <label htmlFor="o-dept" className="sr-only">Department</label>
          <select id="o-dept" className="input" value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
      </div>
      <ErrorBanner message={error} onRetry={load} />
      {!items && !error && <PageLoader skeleton />}
      {items && (
        <div className="card overflow-hidden">
          {items.length === 0 ? (
            <EmptyState icon={UserCog} title="No officers found" message="Add an officer or change the filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr><th className="th">Officer</th><th className="th">Department</th><th className="th">Designation</th><th className="th">Phone</th><th className="th">Active cases</th><th className="th">Status</th><th className="th text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((o) => (
                    <tr key={o._id} className="hover:bg-slate-50">
                      <td className="td"><div className="font-medium">{o.name}</div><div className="text-xs text-slate-500">{o.email}</div></td>
                      <td className="td text-slate-600">{o.department?.name || '—'}</td>
                      <td className="td text-slate-600">{o.designation || '—'}</td>
                      <td className="td text-slate-600">{o.phone || '—'}</td>
                      <td className="td">{o.activeCount}</td>
                      <td className="td"><span className={`rounded px-2.5 py-1 text-xs font-semibold ${o.isActive ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-700'}`}>{o.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="td"><div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(o)} aria-label={`Edit ${o.name}`}><Pencil className="h-4 w-4" /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleting(o)} aria-label={`Remove ${o.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <OfficerForm target={editing} departments={departments} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />
      <ConfirmDialog open={Boolean(deleting)} title="Remove officer?" message={deleting ? `${deleting.name} will be removed. Their active complaints go back to Under Review so they can be reassigned.` : ''} confirmLabel="Remove" onConfirm={remove} onClose={() => setDeleting(null)} loading={busy} />
    </>
  );
}

function OfficerForm({ target, departments, onClose, onDone }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const isNew = target === 'new';

  useEffect(() => {
    if (!target) return;
    setForm(isNew ? empty : { name: target.name, email: target.email, password: '', phone: target.phone || '', department: target.department?._id || '', designation: target.designation || '', isActive: target.isActive });
    setErrors({});
    setServerError('');
  }, [target, isNew]);

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }); };
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter the officer’s name';
    if (isNew && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (isNew && form.password.length < 6) er.password = 'Password must be at least 6 characters';
    if (!isNew && form.password && form.password.length < 6) er.password = 'Password must be at least 6 characters';
    if (!form.department) er.department = 'Choose a department';
    if (form.phone && !/^[0-9+\-\s]{7,15}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      if (isNew) await api.post('/officers', form);
      else {
        const { email, ...rest } = form;
        await api.put(`/officers/${target._id}`, rest);
      }
      toast.success(isNew ? 'Officer added' : 'Officer updated');
      onDone();
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={isNew ? 'Add officer' : 'Edit officer'} wide>
      <form onSubmit={submit} noValidate className="space-y-4">
        <ErrorBanner message={serverError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="of-name" required error={errors.name}><input id="of-name" className={cls('name')} value={form.name} onChange={set('name')} /></Field>
          <Field label="Email" htmlFor="of-email" required error={errors.email} hint={isNew ? undefined : 'Email cannot be changed'}><input id="of-email" type="email" className={cls('email')} value={form.email} onChange={set('email')} disabled={!isNew} /></Field>
          <Field label="Department" htmlFor="of-dept" required error={errors.department}>
            <select id="of-dept" className={cls('department')} value={form.department} onChange={set('department')}>
              <option value="">Select department</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Designation" htmlFor="of-desig"><input id="of-desig" className="input" value={form.designation} onChange={set('designation')} placeholder="e.g. Junior Engineer" /></Field>
          <Field label="Phone" htmlFor="of-phone" error={errors.phone}><input id="of-phone" className={cls('phone')} value={form.phone} onChange={set('phone')} /></Field>
          <Field label={isNew ? 'Password' : 'Reset password'} htmlFor="of-pass" required={isNew} error={errors.password} hint={isNew ? 'At least 6 characters' : 'Leave blank to keep the current password'}>
            <input id="of-pass" type="password" autoComplete="new-password" className={cls('password')} value={form.password} onChange={set('password')} />
          </Field>
        </div>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Account is active (inactive officers cannot log in)
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{isNew ? 'Add officer' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
