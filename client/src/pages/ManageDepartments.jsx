import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Building2, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PageHeader, PageLoader, ErrorBanner, EmptyState, Modal, Field, Spinner, ConfirmDialog } from '../components/ui';

const empty = { name: '', description: '', contactEmail: '', contactPhone: '' };

export default function ManageDepartments() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | department
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => {
    setError('');
    api.get('/departments').then((r) => setItems(r.data.departments)).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(load, [load]);

  return (
    <>
      <PageHeader title="Departments" subtitle="Teams that receive and resolve complaints." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add department</button>} />
      <ErrorBanner message={error} onRetry={load} />
      {!items && !error && <PageLoader />}
      {items && items.length === 0 && <div className="card"><EmptyState icon={Building2} title="No departments yet" message="Add a department so complaints can be assigned." action={<button className="btn btn-primary" onClick={() => setEditing('new')}>Add department</button>} /></div>}
      {items && items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((d) => (
            <div key={d._id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{d.name}</h2>
                <div className="flex shrink-0">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(d)} aria-label={`Edit ${d.name}`}><Pencil className="h-4 w-4" /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => setDeleting(d)} aria-label={`Delete ${d.name}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <p className="mt-1 flex-1 text-sm text-slate-600">{d.description || 'No description'}</p>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                {d.contactEmail && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" aria-hidden="true" />{d.contactEmail}</div>}
                {d.contactPhone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{d.contactPhone}</div>}
              </div>
              <div className="mt-4 flex gap-4 border-t border-slate-100 pt-3 text-sm">
                <span><b>{d.officerCount}</b> officers</span>
                <span><b>{d.complaintCount}</b> complaints</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <DepartmentForm target={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />
      <DeleteDepartment target={deleting} onClose={() => setDeleting(null)} onDone={() => { setDeleting(null); load(); }} />
    </>
  );
}

function DepartmentForm({ target, onClose, onDone }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const isNew = target === 'new';

  useEffect(() => {
    if (!target) return;
    setForm(isNew ? empty : { name: target.name, description: target.description || '', contactEmail: target.contactEmail || '', contactPhone: target.contactPhone || '' });
    setErrors({});
    setServerError('');
  }, [target, isNew]);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter a department name';
    if (form.contactEmail && !/^\S+@\S+\.\S+$/.test(form.contactEmail)) er.contactEmail = 'Enter a valid email address';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      if (isNew) await api.post('/departments', form);
      else await api.put(`/departments/${target._id}`, form);
      toast.success(isNew ? 'Department added' : 'Department updated');
      onDone();
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={isNew ? 'Add department' : 'Edit department'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <ErrorBanner message={serverError} />
        <Field label="Name" htmlFor="d-name" required error={errors.name}>
          <input id="d-name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Description" htmlFor="d-desc">
          <textarea id="d-desc" rows={3} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact email" htmlFor="d-email" error={errors.contactEmail}>
            <input id="d-email" type="email" className={`input ${errors.contactEmail ? 'input-error' : ''}`} value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </Field>
          <Field label="Contact phone" htmlFor="d-phone">
            <input id="d-phone" className="input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{isNew ? 'Add department' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteDepartment({ target, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await api.delete(`/departments/${target._id}`);
      toast.success('Department deleted');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <ConfirmDialog open={Boolean(target)} title="Delete department?" message={target ? `“${target.name}” will be removed. Departments that still have officers or complaints cannot be deleted.` : ''} onConfirm={confirm} onClose={onClose} loading={busy} />
  );
}
