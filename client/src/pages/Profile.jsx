import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Field, Spinner, ErrorBanner } from '../components/ui';
import { formatDate } from '../utils/constants';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [pwServerError, setPwServerError] = useState('');

  useEffect(() => { setForm({ name: user.name, phone: user.phone || '', address: user.address || '' }); }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter your name';
    if (form.phone && !/^[0-9+\-\s]{7,15}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      const { data } = await api.put('/users/profile', form);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pw.currentPassword) er.currentPassword = 'Enter your current password';
    if (pw.newPassword.length < 6) er.newPassword = 'New password must be at least 6 characters';
    if (pw.confirm !== pw.newPassword) er.confirm = 'Passwords do not match';
    setPwErrors(er);
    if (Object.keys(er).length) return;
    setPwSaving(true);
    setPwServerError('');
    try {
      await api.put('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwServerError(errMsg(err));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Keep your contact details up to date." />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} noValidate className="card space-y-4 p-5 sm:p-6">
          <h2 className="font-semibold">Your details</h2>
          <ErrorBanner message={serverError} />
          <Field label="Full name" htmlFor="p-name" required error={errors.name}>
            <input id="p-name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email" htmlFor="p-email" hint="Email cannot be changed">
            <input id="p-email" className="input" value={user.email} disabled />
          </Field>
          <Field label="Phone" htmlFor="p-phone" error={errors.phone}>
            <input id="p-phone" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Address" htmlFor="p-addr">
            <input id="p-addr" className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <dl className="grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-3 text-sm">
            <div><dt className="text-xs text-slate-500">Role</dt><dd className="font-medium capitalize">{user.role}</dd></div>
            <div><dt className="text-xs text-slate-500">Member since</dt><dd className="font-medium">{formatDate(user.createdAt)}</dd></div>
            {user.role === 'officer' && <div><dt className="text-xs text-slate-500">Department</dt><dd className="font-medium">{user.department?.name || '—'}</dd></div>}
            {user.role === 'officer' && <div><dt className="text-xs text-slate-500">Designation</dt><dd className="font-medium">{user.designation || '—'}</dd></div>}
          </dl>
          <div className="flex justify-end"><button className="btn btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save changes</button></div>
        </form>

        <form onSubmit={savePassword} noValidate className="card h-fit space-y-4 p-5 sm:p-6">
          <h2 className="font-semibold">Change password</h2>
          <ErrorBanner message={pwServerError} />
          <Field label="Current password" htmlFor="pw-cur" error={pwErrors.currentPassword}>
            <input id="pw-cur" type="password" autoComplete="current-password" className={`input ${pwErrors.currentPassword ? 'input-error' : ''}`} value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" htmlFor="pw-new" error={pwErrors.newPassword} hint="At least 6 characters">
            <input id="pw-new" type="password" autoComplete="new-password" className={`input ${pwErrors.newPassword ? 'input-error' : ''}`} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-conf" error={pwErrors.confirm}>
            <input id="pw-conf" type="password" autoComplete="new-password" className={`input ${pwErrors.confirm ? 'input-error' : ''}`} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          <div className="flex justify-end"><button className="btn btn-primary" disabled={pwSaving}>{pwSaving && <Spinner className="h-4 w-4" />}Update password</button></div>
        </form>
      </div>
    </>
  );
}
