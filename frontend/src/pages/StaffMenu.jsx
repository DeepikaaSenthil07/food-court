import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Empty, FoodImage, Modal, PageTitle, Spinner, VegMark } from '../components/ui';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import api, { errMsg } from '../api';
import { money } from '../utils';

const blank = { name: '', description: '', price: '', category: '', isVeg: true, stock: 20, image: '', addOns: [], isAvailable: true };

function ItemForm({ initial, categories, onClose }) {
  const [f, setF] = useState({ ...blank, category: categories[0] || '', ...initial });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const upload = async (file) => {
    if (!file) return;
    const body = new FormData();
    body.append('image', file);
    setUploading(true);
    try {
      const { data } = await api.post('/upload', body);
      setF((p) => ({ ...p, image: data.url }));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setUploading(false);
    }
  };

  const setAddOn = (i, k, v) => setF({ ...f, addOns: f.addOns.map((a, j) => (j === i ? { ...a, [k]: v } : a)) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...f, addOns: f.addOns.filter((a) => a.name.trim()) };
      if (initial?._id) await api.put(`/menu/${initial._id}`, payload);
      else await api.post('/menu', payload);
      toast.success(initial?._id ? 'Item updated' : 'Item added');
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={initial?._id ? 'Edit item' : 'Add menu item'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div className="flex items-center gap-3">
          <FoodImage src={f.image} className="h-20 w-20 rounded-lg" />
          <div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files[0])} />
            <button type="button" className="btn-outline" disabled={uploading} onClick={() => fileRef.current.click()}><ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload image'}</button>
            <p className="mt-1 text-xs text-slate-500">Max 3 MB</p>
          </div>
        </div>
        <div><label className="label">Name *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label">Description</label><textarea className="input" rows={2} value={f.description} onChange={set('description')} /></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label">Price *</label><input className="input" type="number" min="0" step="0.5" required value={f.price} onChange={set('price')} /></div>
          <div><label className="label">Stock</label><input className="input" type="number" min="0" value={f.stock} onChange={set('stock')} /></div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={f.category} onChange={set('category')}>
              {[...new Set([...categories, f.category].filter(Boolean))].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" className="accent-green-600" checked={f.isVeg} onChange={() => setF({ ...f, isVeg: true })} /> Veg</label>
          <label className="flex items-center gap-2"><input type="radio" className="accent-red-600" checked={!f.isVeg} onChange={() => setF({ ...f, isVeg: false })} /> Non-veg</label>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between"><span className="label mb-0">Add-ons</span>
            <button type="button" className="text-sm text-orange-600" onClick={() => setF({ ...f, addOns: [...f.addOns, { name: '', price: 0 }] })}>+ Add</button></div>
          {f.addOns.map((a, i) => (
            <div key={i} className="mb-2 flex gap-2">
              <input className="input" placeholder="e.g. Extra cheese" value={a.name} onChange={(e) => setAddOn(i, 'name', e.target.value)} />
              <input className="input w-24" type="number" min="0" placeholder="₹" value={a.price} onChange={(e) => setAddOn(i, 'price', e.target.value)} />
              <button type="button" onClick={() => setF({ ...f, addOns: f.addOns.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button className="btn-primary w-full" disabled={busy || uploading}>{busy ? 'Saving…' : 'Save item'}</button>
      </form>
    </Modal>
  );
}

export default function StaffMenu() {
  const { items, loading } = useMenu();
  const { college } = useAuth();
  const [editing, setEditing] = useState(null); // null | {} | item
  const [q, setQ] = useState('');

  const patch = async (item, body) => {
    try { await api.patch(`/menu/${item._id}/availability`, body); } catch (err) { toast.error(errMsg(err)); }
  };
  const del = async (item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try { await api.delete(`/menu/${item._id}`); toast.success('Deleted'); } catch (err) { toast.error(errMsg(err)); }
  };

  const list = items.filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <PageTitle right={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add item</button>}>Menu & stock</PageTitle>
      <input className="input mb-4" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />

      {loading && !items.length ? <Spinner /> : !list.length ? <Empty>No items yet. Add your first dish.</Empty> : (
        <div className="space-y-3">
          {list.map((i) => (
            <div key={i._id} className={`card flex flex-wrap items-center gap-3 ${!i.isAvailable || i.stock <= 0 ? 'opacity-70' : ''}`}>
              <FoodImage src={i.image} className="h-16 w-16 shrink-0 rounded-lg" />
              <div className="min-w-[160px] flex-1">
                <div className="flex items-center gap-2"><VegMark isVeg={i.isVeg} /><span className="font-semibold">{i.name}</span></div>
                <p className="text-sm text-slate-500">{i.category} · {money(i.price)}{i.addOns?.length ? ` · ${i.addOns.length} add-on(s)` : ''}</p>
              </div>
              <div className="flex items-center gap-1" title="Available count">
                <button className="rounded border border-slate-300 p-1.5 dark:border-slate-700" onClick={() => patch(i, { stock: Math.max(0, i.stock - 1) })}><Minus className="h-4 w-4" /></button>
                <input
                  className="input w-16 text-center" type="number" min="0" key={i.stock} defaultValue={i.stock}
                  onBlur={(e) => Number(e.target.value) !== i.stock && patch(i, { stock: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                />
                <button className="rounded border border-slate-300 p-1.5 dark:border-slate-700" onClick={() => patch(i, { stock: i.stock + 1 })}><Plus className="h-4 w-4" /></button>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-orange-500" checked={i.isAvailable} onChange={(e) => patch(i, { isAvailable: e.target.checked })} /> Available
              </label>
              <button className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setEditing(i)}><Pencil className="h-4 w-4" /></button>
              <button className="rounded p-2 text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => del(i)}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
      {editing && <ItemForm initial={editing} categories={college?.categories || []} onClose={() => setEditing(null)} />}
    </>
  );
}
