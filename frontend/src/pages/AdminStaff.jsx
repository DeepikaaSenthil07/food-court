import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { Empty, PageTitle, Spinner } from '../components/ui';
import api, { errMsg } from '../api';

export default function AdminStaff() {
  const [list, setList] = useState(null);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/staff').then((r) => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/staff', f);
      toast.success('Staff account created');
      setF({ name: '', email: '', password: '' });
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const del = async (s) => {
    if (!window.confirm(`Remove ${s.name}?`)) return;
    try { await api.delete(`/staff/${s.id}`); load(); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageTitle>Food court staff</PageTitle>
      <form onSubmit={add} className="card mb-4 grid gap-3 sm:grid-cols-4">
        <input className="input" required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" required placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" required minLength={6} placeholder="Temporary password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button className="btn-primary" disabled={busy}>Add staff</button>
      </form>
      {!list ? <Spinner /> : !list.length ? <Empty>No staff accounts yet.</Empty> : (
        <div className="space-y-2">
          {list.map((s) => (
            <div key={s.id} className="card flex items-center justify-between">
              <div><p className="font-semibold">{s.name}</p><p className="text-sm text-slate-500">{s.email}</p></div>
              <button className="rounded p-2 text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => del(s)}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">Share the email and temporary password with the staff member. They can change it using "Forgot password".</p>
    </>
  );
}
