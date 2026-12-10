import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';

export default function RegisterCollege() {
  const { user, registerCollege } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({
    collegeName: '', city: '', studentDomain: '', facultyDomain: '',
    baseMinutes: 5, perItemMinutes: 1, adminName: '', adminEmail: '', adminPassword: '',
  });
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/home" replace />;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await registerCollege(f);
      toast.success(`${data.college.name} registered. College code: ${data.college.code}`, { duration: 7000 });
      nav('/admin/settings');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Register your college" subtitle="Set up the food court for your campus. You become the college admin.">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">College</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">College name *</label><input className="input" required value={f.collegeName} onChange={set('collegeName')} /></div>
          <div className="sm:col-span-2"><label className="label">City</label><input className="input" value={f.city} onChange={set('city')} /></div>
        </div>

        <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Who can sign up</h2>
        <div>
          <label className="label">Student email domain *</label>
          <input className="input" required placeholder="student.college.edu" value={f.studentDomain} onChange={set('studentDomain')} />
        </div>
        <div>
          <label className="label">Faculty email domain *</label>
          <input className="input" required placeholder="college.edu" value={f.facultyDomain} onChange={set('facultyDomain')} />
        </div>
        <p className="text-xs text-slate-500">Anyone whose email ends with one of these domains can sign up, as student or faculty respectively.</p>

        <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Preparation time estimate</h2>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Base (minutes)</label><input className="input" type="number" min="0" max="60" step="0.5" value={f.baseMinutes} onChange={set('baseMinutes')} /></div>
          <div><label className="label">Per queued item (min)</label><input className="input" type="number" min="0" max="15" step="0.5" value={f.perItemMinutes} onChange={set('perItemMinutes')} /></div>
        </div>

        <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Admin account</h2>
        <div><label className="label">Your name *</label><input className="input" required value={f.adminName} onChange={set('adminName')} /></div>
        <div><label className="label">Admin email *</label><input className="input" type="email" required value={f.adminEmail} onChange={set('adminEmail')} /></div>
        <div><label className="label">Password * (min 6)</label><input className="input" type="password" required minLength={6} autoComplete="new-password" value={f.adminPassword} onChange={set('adminPassword')} /></div>

        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Registering…' : 'Register college'}</button>
        <p className="text-center text-sm"><Link to="/login" className="text-orange-600 hover:underline">Already registered? Log in</Link></p>
      </form>
    </AuthShell>
  );
}
