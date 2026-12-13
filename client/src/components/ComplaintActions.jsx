import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { Modal, Field, Spinner, StarRating } from './ui';
import { PRIORITIES, STATUSES } from '../utils/constants';

// ---------- Admin: assign department / officer ----------
export function AssignModal({ complaint, onClose, onDone }) {
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [form, setForm] = useState({ department: '', officer: '', priority: 'Medium' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!complaint) return;
    setForm({
      department: complaint.department?._id || '',
      officer: complaint.officer?._id || '',
      priority: complaint.priority || 'Medium',
    });
    setError('');
    Promise.all([api.get('/departments'), api.get('/officers')])
      .then(([d, o]) => {
        setDepartments(d.data.departments);
        setOfficers(o.data.officers.filter((x) => x.isActive));
      })
      .catch((e) => setError(errMsg(e)));
  }, [complaint]);

  const deptOfficers = officers.filter((o) => o.department?._id === form.department);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.department) return setError('Choose a department');
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put(`/complaints/${complaint._id}/assign`, form);
      toast.success('Complaint assigned');
      onDone(data.complaint);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(complaint)} onClose={onClose} title="Assign complaint">
      {complaint && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{complaint.complaintId}</span> – {complaint.title}
          </p>
          <Field label="Department" htmlFor="as-dept" required>
            <select id="as-dept" className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, officer: '' })}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Officer" htmlFor="as-off" hint={form.department && !deptOfficers.length ? 'No active officers in this department yet.' : 'Optional. Choosing an officer moves the complaint to Assigned.'}>
            <select id="as-off" className="input" value={form.officer} onChange={(e) => setForm({ ...form, officer: e.target.value })} disabled={!form.department}>
              <option value="">No officer yet</option>
              {deptOfficers.map((o) => (
                <option key={o._id} value={o._id}>{o.name} – {o.designation || 'Officer'} ({o.activeCount} active)</option>
              ))}
            </select>
          </Field>
          <Field label="Priority" htmlFor="as-pri">
            <select id="as-pri" className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save assignment</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// ---------- Admin / Officer: update status ----------
export function StatusModal({ complaint, role, onClose, onDone }) {
  const options = role === 'officer' ? ['In Progress', 'Resolved'] : STATUSES;
  const [status, setStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!complaint) return;
    setStatus(options.includes(complaint.status) ? complaint.status : options[0]);
    setRemarks('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaint]);

  const needsRemarks = status === 'Resolved' || status === 'Rejected';

  const submit = async (e) => {
    e.preventDefault();
    if (needsRemarks && !remarks.trim()) return setError(status === 'Resolved' ? 'Add resolution remarks' : 'Add a reason for rejecting');
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put(`/complaints/${complaint._id}/status`, { status, remarks });
      toast.success(`Status updated to ${status}`);
      onDone(data.complaint);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(complaint)} onClose={onClose} title="Update progress">
      {complaint && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{complaint.complaintId}</span> – {complaint.title}
          </p>
          <Field label="New status" htmlFor="st-status">
            <select id="st-status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {options.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field
            label={status === 'Resolved' ? 'Resolution remarks' : status === 'Rejected' ? 'Reason for rejection' : 'Remarks'}
            htmlFor="st-remarks"
            required={needsRemarks}
            hint="Citizens can see these remarks in the status history."
          >
            <textarea id="st-remarks" rows={4} className="input" maxLength={500} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder={status === 'Resolved' ? 'Describe what was done to fix the issue' : 'Add a short update for the citizen'} />
          </Field>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save update</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// ---------- Citizen: create or edit feedback ----------
export function FeedbackModal({ complaint, feedback, onClose, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRating(feedback?.rating || 0);
    setComment(feedback?.comment || '');
    setError('');
  }, [complaint, feedback]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError('Choose a star rating');
    setSaving(true);
    setError('');
    try {
      const { data } = feedback
        ? await api.put(`/feedback/${feedback._id}`, { rating, comment })
        : await api.post('/feedback', { complaint: complaint._id, rating, comment });
      toast.success(feedback ? 'Feedback updated' : 'Thank you for your feedback');
      onDone(data.feedback);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(complaint)} onClose={onClose} title={feedback ? 'Edit feedback' : 'Rate this resolution'}>
      {complaint && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{complaint.complaintId}</span> – {complaint.title}
          </p>
          <Field label="How satisfied are you with the resolution?" required>
            <StarRating value={rating} onChange={setRating} size="h-8 w-8" />
          </Field>
          <Field label="Comments" htmlFor="fb-comment">
            <textarea id="fb-comment" rows={4} maxLength={1000} className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Tell us what went well or what could be better" />
          </Field>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{feedback ? 'Save changes' : 'Submit feedback'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
