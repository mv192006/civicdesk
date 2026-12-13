import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/axios';
import { Field, Spinner, ErrorBanner } from '../components/ui';
import { PortalShell } from '../components/GovernmentUI';
import { homeFor } from '../utils/constants';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors({ ...errors, [k]: '' });
  };
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (form.phone && !/^[0-9+\-\s]{7,15}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    if (form.password.length < 6) er.password = 'Password must be at least 6 characters';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      const { confirm, ...payload } = form;
      const u = await register(payload);
      toast.success('Account created. Welcome to CivicDesk!');
      navigate(homeFor(u.role), { replace: true });
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalShell>
    <div className="flex min-h-[60vh] items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-lg">
        <form onSubmit={submit} noValidate className="card space-y-5 p-6 sm:p-8">
          <div>
            <h1 className="text-xl font-bold">Create your citizen account</h1>
            <p className="mt-1 text-sm text-slate-600">Report issues and follow them until they are fixed.</p>
          </div>
          <ErrorBanner message={serverError} />
          <Field label="Full name" htmlFor="r-name" required error={errors.name} hint="Enter your name as you would like it displayed.">
            <input id="r-name" autoComplete="name" className={cls('name')} value={form.name} onChange={set('name')} />
          </Field>
          <div className="space-y-5">
            <Field label="Email" htmlFor="r-email" required error={errors.email} hint="Use an email address you can access.">
              <input id="r-email" type="email" autoComplete="email" className={cls('email')} value={form.email} onChange={set('email')} />
            </Field>
            <Field label="Phone" htmlFor="r-phone" error={errors.phone} hint="Optional. Include your area code if needed.">
              <input id="r-phone" type="tel" autoComplete="tel" className={cls('phone')} value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
          <Field label="Address" htmlFor="r-addr" hint="Optional. Enter your area or locality.">
            <input id="r-addr" autoComplete="street-address" className="input" value={form.address} onChange={set('address')} placeholder="Area or locality" />
          </Field>
          <div className="space-y-5">
          <Field label="Password" htmlFor="r-pass" required error={errors.password} hint="Use at least 6 characters.">
            <div className="relative"><input id="r-pass" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={`${cls('password')} pr-24`} value={form.password} onChange={set('password')} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-1 top-0 min-h-11 rounded px-3 text-sm font-medium text-brand-700">{showPassword ? <><EyeOff className="mr-1 inline h-4 w-4" />Hide</> : <><Eye className="mr-1 inline h-4 w-4" />Show</>}</button></div>
            </Field>
            <Field label="Confirm password" htmlFor="r-conf" required error={errors.confirm} hint="Enter the same password again.">
              <input id="r-conf" type="password" autoComplete="new-password" className={cls('confirm')} value={form.confirm} onChange={set('confirm')} />
            </Field>
          </div>
          <button className="btn btn-primary w-full" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Create account</button>
          <p className="text-center text-sm text-slate-600">Already registered? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
        </form>
      </div>
    </div>
    </PortalShell>
  );
}
