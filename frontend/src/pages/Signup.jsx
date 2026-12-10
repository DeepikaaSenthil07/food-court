import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';

export default function Signup() {
  const { user, signup } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInfo(null);
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return;
    const t = setTimeout(() => {
      api.get('/colleges/lookup', { params: { email: f.email } }).then((r) => setInfo(r.data)).catch(() => setInfo({ error: true }));
    }, 400);
    return () => clearTimeout(t);
  }, [f.email]);

  if (user) return <Navigate to="/home" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await signup(f);
      toast.success('Account created');
      nav('/home');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Sign up with your college email. Your role is detected from the email domain.">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Full name</label>
          <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div>
          <label className="label">College email</label>
          <input className="input" type="email" required placeholder="name@student.college.edu" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          {info && !info.error && <p className="mt-1 text-sm text-green-600">Joining {info.name} as {info.role}</p>}
          {info?.error && <p className="mt-1 text-sm text-red-600">No college is registered for this email domain</p>}
        </div>
        <div>
          <label className="label">Password (min 6 characters)</label>
          <input className="input" type="password" required minLength={6} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full" disabled={busy || info?.error}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="text-center text-sm text-slate-500">Already registered? <Link to="/login" className="text-orange-600 hover:underline">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
