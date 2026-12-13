import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { PageHeader, Field, Spinner, PageLoader, ErrorBanner } from '../components/ui';
import { CATEGORIES, PRIORITIES, imgUrl } from '../utils/constants';
import { LocationPicker } from '../components/ComplaintMap';

const empty = { title: '', category: '', priority: 'Medium', location: '', description: '' };

// Used both for creating a complaint and for editing a "Submitted" one (/citizen/complaints/:id/edit)
export default function SubmitComplaint() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [locationMessage, setLocationMessage] = useState('');

  useEffect(() => {
    if (!editing) return;
    api
      .get(`/complaints/${id}`)
      .then(({ data }) => {
        const c = data.complaint;
        if (c.status !== 'Submitted') {
          toast.error('Only complaints that have not been reviewed can be edited');
          return navigate(`/complaints/${id}`, { replace: true });
        }
        setForm({ title: c.title, category: c.category, priority: c.priority, location: c.location, description: c.description });
        setCoordinates(c.coordinates || null);
        setPreview(imgUrl(c.image));
      })
      .catch((e) => setServerError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id, editing, navigate]);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors({ ...errors, [k]: '' });
  };

  const pickFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!/^image\/(jpe?g|png|webp|gif)$/.test(f.type)) return setErrors({ ...errors, image: 'Choose a JPG, PNG, WEBP or GIF image' });
    if (f.size > 5 * 1024 * 1024) return setErrors({ ...errors, image: 'Image must be 5 MB or smaller' });
    setErrors({ ...errors, image: '' });
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 5) e.title = 'Title must be at least 5 characters';
    if (!form.category) e.category = 'Choose a category';
    if (!form.location.trim()) e.location = 'Tell us where the problem is';
    if (form.description.trim().length < 10) e.description = 'Describe the problem in at least 10 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v.trim ? v.trim() : v));
    if (file) fd.append('image', file);
    fd.append('coordinates', coordinates ? JSON.stringify(coordinates) : '');
    setSaving(true);
    try {
      const { data } = editing ? await api.put(`/complaints/${id}`, fd) : await api.post('/complaints', fd);
      toast.success(editing ? 'Complaint updated' : `Complaint submitted · ${data.complaint.complaintId}`);
      navigate(`/complaints/${data.complaint._id}`);
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  return (
    <>
      <PageHeader title={editing ? 'Edit complaint' : 'Submit a complaint'} subtitle="Give enough detail for the right team to find and fix the problem." />
      <form onSubmit={submit} noValidate className="card max-w-3xl space-y-5 p-5 sm:p-6">
        <ErrorBanner message={serverError} />
        <Field label="Title" htmlFor="c-title" required error={errors.title}>
          <input id="c-title" className={cls('title')} value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Deep pothole near the bus stop" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="c-cat" required error={errors.category}>
            <select id="c-cat" className={cls('category')} value={form.category} onChange={set('category')}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Priority" htmlFor="c-pri" hint="Choose High only if the issue is a safety risk.">
            <select id="c-pri" className="input" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Location" htmlFor="c-loc" required error={errors.location}>
          <input id="c-loc" className={cls('location')} value={form.location} onChange={set('location')} maxLength={200} placeholder="Street, landmark or area" />
        </Field>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><label className="text-sm font-medium text-slate-700">Pin the issue on the map (optional)</label><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-secondary btn-sm" onClick={() => {
            setLocationMessage('');
            if (!navigator.geolocation) return setLocationMessage('Location access is unavailable in this browser. You can still submit without a pin.');
            navigator.geolocation.getCurrentPosition(({ coords }) => { setCoordinates({ lat: coords.latitude, lng: coords.longitude }); setLocationMessage(''); }, () => setLocationMessage('Location permission was denied. You can still submit without a pin.'));
          }}>Use my current location</button>{coordinates && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCoordinates(null)}>Remove pin</button>}</div></div>
          <div className="overflow-hidden rounded border border-slate-300"><LocationPicker value={coordinates} onChange={setCoordinates} /></div>
          {coordinates && <p className="text-xs text-slate-500">Pin selected: {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}</p>}
          {locationMessage && <p role="status" className="text-sm text-amber-800">{locationMessage}</p>}
        </div>
        <Field label="Description" htmlFor="c-desc" required error={errors.description} hint={`${form.description.length}/2000`}>
          <textarea id="c-desc" rows={5} className={cls('description')} value={form.description} onChange={set('description')} maxLength={2000} placeholder="What is wrong, since when, and how does it affect people?" />
        </Field>

        <Field label="Photo" htmlFor="c-img" error={errors.image} hint="Optional. JPG, PNG, WEBP or GIF up to 5 MB.">
          {preview ? (
            <div className="relative inline-block">
              <img src={preview} alt="Complaint preview" className="max-h-56 rounded-md border border-slate-200" />
              <button type="button" onClick={() => { setFile(null); setPreview(''); }} aria-label="Remove photo" className="absolute right-2 top-2 min-h-11 min-w-11 rounded border border-gray-300 bg-white shadow-sm hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label htmlFor="c-img" className="flex cursor-pointer flex-col items-center gap-2 rounded-md border-2 border-dashed border-slate-300 px-4 py-8 text-sm text-slate-600 hover:border-brand-400 hover:bg-brand-50/40">
              <ImagePlus className="h-7 w-7 text-brand-600" aria-hidden="true" />
              Click to choose a photo
            </label>
          )}
          <input id="c-img" type="file" accept="image/*" className="sr-only" onChange={pickFile} />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{editing ? 'Save changes' : 'Submit complaint'}</button>
        </div>
      </form>
    </>
  );
}
