import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { FoodImage, Modal, VegMark } from './ui';
import { money } from '../utils';

function AddOnModal({ item, onClose, onAdd }) {
  const [picked, setPicked] = useState([]);
  const toggle = (a) => setPicked((p) => (p.some((x) => x.name === a.name) ? p.filter((x) => x.name !== a.name) : [...p, a]));
  const total = item.price + picked.reduce((s, a) => s + a.price, 0);
  return (
    <Modal title={item.name} onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">Choose add-ons (optional)</p>
      <div className="space-y-2">
        {item.addOns.map((a) => (
          <label key={a.name} className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <span className="flex items-center gap-2">
              <input type="checkbox" checked={picked.some((x) => x.name === a.name)} onChange={() => toggle(a)} className="h-4 w-4 accent-orange-500" />
              {a.name}
            </span>
            <span className="text-sm text-slate-500">+{money(a.price)}</span>
          </label>
        ))}
      </div>
      <button className="btn-primary mt-4 w-full" onClick={() => { onAdd(picked); onClose(); }}>Add to cart · {money(total)}</button>
    </Modal>
  );
}

export default function MenuCard({ item }) {
  const { add, inc, dec, lines, qtyOf } = useCart();
  const [modal, setModal] = useState(false);

  const inCart = qtyOf(item._id);
  const soldOut = !item.isAvailable || item.stock <= 0;
  const atLimit = inCart >= item.stock;
  const hasAddOns = item.addOns?.length > 0;
  const plainLine = lines.find((l) => l.menuItemId === item._id && l.addOns.length === 0);

  return (
    <div className={`card flex flex-col overflow-hidden p-0 transition ${soldOut ? 'opacity-50 grayscale' : ''}`}>
      <FoodImage src={item.image} className="h-36 w-full" />
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start gap-2">
          <span className="mt-1"><VegMark isVeg={item.isVeg} /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-tight">{item.name}</h3>
            <p className="text-xs text-slate-500">{item.category}</p>
          </div>
          <span className="font-semibold">{money(item.price)}</span>
        </div>
        {item.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{item.description}</p>}
        {!soldOut && item.stock <= 5 && <p className="mt-1 text-xs font-medium text-amber-600">Only {item.stock} left</p>}

        <div className="mt-auto pt-3">
          {soldOut ? (
            <button disabled className="btn-outline w-full">Sold out</button>
          ) : hasAddOns ? (
            <button disabled={atLimit} onClick={() => setModal(true)} className="btn-primary w-full">
              {atLimit ? 'Max reached' : inCart ? `Add more (${inCart} in cart)` : 'Add +'}
            </button>
          ) : plainLine ? (
            <div className="flex items-center justify-between rounded-lg border border-orange-500 p-1">
              <button onClick={() => dec(plainLine.key)} className="rounded p-2 text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800"><Minus className="h-4 w-4" /></button>
              <span className="font-semibold">{plainLine.qty}</span>
              <button disabled={atLimit} onClick={() => inc(plainLine.key)} className="rounded p-2 text-orange-600 hover:bg-orange-50 disabled:opacity-30 dark:hover:bg-slate-800"><Plus className="h-4 w-4" /></button>
            </div>
          ) : (
            <button onClick={() => add(item)} className="btn-primary w-full">Add +</button>
          )}
        </div>
      </div>
      {modal && <AddOnModal item={item} onClose={() => setModal(false)} onAdd={(a) => add(item, a)} />}
    </div>
  );
}
