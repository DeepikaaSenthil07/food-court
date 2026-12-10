import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, ImagePlus, X } from 'lucide-react';
import { PageTitle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';

export default function AdminSettings() {
  const { college, setCollege } = useAuth();
  const [f, setF] = useState(null);
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  useEffect(() => { if (college && !f) setF({ name: college.name, city: college.city, logo: college.logo, baseMinutes: college.baseMinutes, perItemMinutes: college.perItemMinutes, categories: college.categories }); }, [college]);
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const uploadLogo = async (file) => {
    if (!file) return;
    const body = new FormData();
    body.append('image', file);
    try {
      const { data } = await api.post('/upload', body);
      setF((p) => ({ ...p, logo: data.url }));
    } catch (err) { toast.error(errMsg(err)); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/colleges/me', f);
      setCollege(data);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const addCat = () => {
    const c = cat.trim();
    if (c && !f.categories.includes(c)) setF({ ...f, categories: [...f.categories, c] });
    setCat('');
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>College settings</PageTitle>
      <div className="card mb-4 space-y-2 text-sm">
        <div className="flex items-center justify-between"><span className="text-slate-500">College code</span>
          <button className="inline-flex items-center gap-1 font-mono font-semibold" onClick={() => { navigator.clipboard?.writeText(college.code); toast.success('Copied'); }}>{college.code} <Copy className="h-3 w-3" /></button></div>
        <div className="flex justify-between"><span className="text-slate-500">Student email domain</span><span className="font-medium">@{college.studentDomain}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Faculty email domain</span><span className="font-medium">@{college.facultyDomain}</span></div>
      </div>

      <form onSubmit={save} className="card space-y-3">
        <div className="flex items-center gap-3">
          {f.logo ? <img src={f.logo} alt="" className="h-16 w-16 rounded-lg object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-2xl dark:bg-slate-800">🏫</div>}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => uploadLogo(e.target.files[0])} />
          <button type="button" className="btn-outline" onClick={() => fileRef.current.click()}><ImagePlus className="h-4 w-4" /> Upload logo</button>
        </div>
        <div><label className="label">College name</label><input className="input" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label">City</label><input className="input" value={f.city} onChange={set('city')} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Base prep time (min)</label><input className="input" type="number" min="0" max="60" step="0.5" value={f.baseMinutes} onChange={set('baseMinutes')} /></div>
          <div><label className="label">Per queued item (min)</label><input className="input" type="number" min="0" max="15" step="0.5" value={f.perItemMinutes} onChange={set('perItemMinutes')} /></div>
        </div>
        <p className="text-xs text-slate-500">Estimated wait = base + (items already in queue + items in this order) × per-item time.</p>
        <div>
          <label className="label">Menu categories</label>
          <div className="mb-2 flex flex-wrap gap-2">
            {f.categories.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm dark:bg-slate-800">{c}
                <button type="button" onClick={() => setF({ ...f, categories: f.categories.filter((x) => x !== c) })}><X className="h-3 w-3" /></button></span>
            ))}
          </div>
          <div className="flex gap-2">
            <input className="input" placeholder="New category" value={cat} onChange={(e) => setCat(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCat())} />
            <button type="button" className="btn-outline" onClick={addCat}>Add</button>
          </div>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </div>
  );
}
