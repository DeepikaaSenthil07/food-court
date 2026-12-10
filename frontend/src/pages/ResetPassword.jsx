import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import api, { errMsg } from '../api';

export default function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/reset/${token}`, { password });
      toast.success(data.message);
      nav('/login');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Set a new password">
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="password" required minLength={6} placeholder="New password (min 6 characters)" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
      <p className="mt-4 text-center text-sm"><Link to="/login" className="text-orange-600 hover:underline">Back to login</Link></p>
    </AuthShell>
  );
}
