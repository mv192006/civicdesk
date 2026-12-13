import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/axios';
import { Field, Spinner, ErrorBanner } from '../components/ui';
import { PortalShell } from '../components/GovernmentUI';
import { homeFor } from '../utils/constants';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (!form.password) er.password = 'Enter your password';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    setServerError('');
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate(location.state?.from || homeFor(u.role), { replace: true });
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalShell>
      <div className="flex min-h-[60vh] items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md">
        <form onSubmit={submit} noValidate className="card space-y-5 p-6 sm:p-8">
          <div>
            <h1 className="text-xl font-bold">Log in to CivicDesk</h1>
            <p className="mt-1 text-sm text-slate-600">Citizens, officers and administrators sign in here.</p>
          </div>
          <ErrorBanner message={serverError} />
          <Field label="Email" htmlFor="l-email" error={errors.email} hint="Use the email address associated with your account.">
            <input id="l-email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Password" htmlFor="l-pass" error={errors.password} hint="Enter your account password.">
            <div className="relative">
              <input id="l-pass" type={show ? 'text' : 'password'} autoComplete="current-password" className={`input pr-10 ${errors.password ? 'input-error' : ''}`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1 min-h-10 rounded px-2 text-sm font-medium text-brand-700 hover:bg-slate-100">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <button className="btn btn-primary w-full" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Log in</button>
          <p className="text-center text-sm text-slate-600">New to CivicDesk? <Link to="/register" className="font-semibold text-brand-700 hover:underline">Create a citizen account</Link></p>
        </form>
        <div className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-xs text-slate-600">
          <div className="mb-1 font-semibold text-slate-700">Demo accounts (after running the seed script)</div>
          <div>Citizen: anita@civicdesk.test / Citizen@123</div>
          <div>Officer: rahul.deshmukh@civicdesk.test / Officer@123</div>
          <div>Admin: admin@civicdesk.test / Admin@123</div>
        </div>
      </div>
      </div>
    </PortalShell>
  );
}
