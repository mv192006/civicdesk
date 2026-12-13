import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Users, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PageHeader, PageLoader, ErrorBanner, EmptyState, Modal, Field, Spinner, ConfirmDialog, useDebounced } from '../components/ui';
import { formatDate } from '../utils/constants';

const empty = { name: '', email: '', password: '', phone: '', address: '', isActive: true };

export default function ManageCitizens() {
  const [items, setItems] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const search = useDebounced(searchText);

  const load = useCallback(() => {
    setError('');
    api.get('/users', { params: { role: 'citizen', ...(search && { search }) } }).then((r) => setItems(r.data.users)).catch((e) => setError(errMsg(e)));
  }, [search]);
  useEffect(load, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/users/${deleting._id}`);
      toast.success('Citizen deleted');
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
      <PageHeader title="Citizens" subtitle="Everyone registered to report complaints." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add citizen</button>} />
      <div className="card mb-4 p-4">
        <div className="relative">
          <label htmlFor="u-search" className="sr-only">Search citizens</label>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input id="u-search" className="input pl-9" placeholder="Search by name, email or phone" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </div>
      </div>
      <ErrorBanner message={error} onRetry={load} />
      {!items && !error && <PageLoader skeleton />}
      {items && (
        <div className="card overflow-hidden">
          {items.length === 0 ? <EmptyState icon={Users} title="No citizens found" message="Try a different search." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr><th className="th">Citizen</th><th className="th">Phone</th><th className="th">Address</th><th className="th">Complaints</th><th className="th">Joined</th><th className="th">Status</th><th className="th text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="td"><div className="font-medium">{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></td>
                      <td className="td text-slate-600">{u.phone || '—'}</td>
                      <td className="td max-w-[200px] truncate text-slate-600">{u.address || '—'}</td>
                      <td className="td">{u.complaintCount}</td>
                      <td className="td whitespace-nowrap text-slate-600">{formatDate(u.createdAt)}</td>
                      <td className="td"><span className={`rounded px-2.5 py-1 text-xs font-semibold ${u.isActive ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className="td"><div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`}><Pencil className="h-4 w-4" /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleting(u)} aria-label={`Delete ${u.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <CitizenForm target={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />
      <ConfirmDialog open={Boolean(deleting)} title="Delete citizen?" message={deleting ? `${deleting.name} and all of their ${deleting.complaintCount} complaint(s) and feedback will be permanently deleted.` : ''} onConfirm={remove} onClose={() => setDeleting(null)} loading={busy} />
    </>
  );
}

function CitizenForm({ target, onClose, onDone }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const isNew = target === 'new';

  useEffect(() => {
    if (!target) return;
    setForm(isNew ? empty : { name: target.name, email: target.email, password: '', phone: target.phone || '', address: target.address || '', isActive: target.isActive });
    setErrors({});
    setServerError('');
  }, [target, isNew]);

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }); };
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter a name';
    if (isNew && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (isNew && form.password.length < 6) er.password = 'Password must be at least 6 characters';
    if (form.phone && !/^[0-9+\-\s]{7,15}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      if (isNew) await api.post('/users', { ...form, role: 'citizen' });
      else await api.put(`/users/${target._id}`, { name: form.name, phone: form.phone, address: form.address, isActive: form.isActive });
      toast.success(isNew ? 'Citizen added' : 'Citizen updated');
      onDone();
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={isNew ? 'Add citizen' : 'Edit citizen'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <ErrorBanner message={serverError} />
        <Field label="Full name" htmlFor="cz-name" required error={errors.name}><input id="cz-name" className={cls('name')} value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" htmlFor="cz-email" required error={errors.email} hint={isNew ? undefined : 'Email cannot be changed'}><input id="cz-email" type="email" className={cls('email')} value={form.email} onChange={set('email')} disabled={!isNew} /></Field>
        {isNew && <Field label="Password" htmlFor="cz-pass" required error={errors.password}><input id="cz-pass" type="password" autoComplete="new-password" className={cls('password')} value={form.password} onChange={set('password')} /></Field>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" htmlFor="cz-phone" error={errors.phone}><input id="cz-phone" className={cls('phone')} value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Address" htmlFor="cz-addr"><input id="cz-addr" className="input" value={form.address} onChange={set('address')} /></Field>
        </div>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Account is active (inactive citizens cannot log in)
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{isNew ? 'Add citizen' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
