import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Empty, FoodImage, PageTitle, VegMark } from '../components/ui';
import { useCart } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { lineTotal, money, unitPrice } from '../utils';

export default function Cart() {
  const { lines, inc, dec, remove, qtyOf, total } = useCart();
  const { items } = useMenu();
  const nav = useNavigate();

  if (!lines.length) {
    return (
      <>
        <PageTitle>Your cart</PageTitle>
        <Empty>Your cart is empty. <Link to="/menu" className="text-orange-600 hover:underline">Browse the menu</Link></Empty>
      </>
    );
  }

  const menuOf = (id) => items.find((i) => i._id === id);
  const problem = (l) => {
    const m = menuOf(l.menuItemId);
    if (!m || !m.isAvailable || m.stock <= 0) return 'No longer available. Remove it to continue.';
    if (qtyOf(l.menuItemId) > m.stock) return `Only ${m.stock} left. Reduce the quantity.`;
    return null;
  };
  const blocked = lines.some(problem);

  return (
    <>
      <PageTitle>Your cart</PageTitle>
      <div className="space-y-3">
        {lines.map((l) => {
          const m = menuOf(l.menuItemId);
          const err = problem(l);
          const atLimit = m ? qtyOf(l.menuItemId) >= m.stock : true;
          return (
            <div key={l.key} className="card flex gap-3">
              <FoodImage src={l.image} className="h-20 w-20 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><VegMark isVeg={l.isVeg} /><h3 className="truncate font-semibold">{l.name}</h3></div>
                {l.addOns.length > 0 && <p className="text-xs text-slate-500">+ {l.addOns.map((a) => a.name).join(', ')}</p>}
                <p className="text-sm text-slate-500">{money(unitPrice(l))} each</p>
                {err && <p className="mt-1 text-xs font-medium text-red-600">{err}</p>}
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700">
                    <button onClick={() => dec(l.key)} className="p-2"><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center text-sm font-semibold">{l.qty}</span>
                    <button disabled={atLimit} onClick={() => inc(l.key)} className="p-2 disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                  </div>
                  <button onClick={() => remove(l.key)} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="font-semibold">{money(lineTotal(l))}</div>
            </div>
          );
        })}
      </div>

      <div className="card mt-4 flex items-center justify-between">
        <div><p className="text-sm text-slate-500">Total</p><p className="text-2xl font-bold">{money(total)}</p></div>
        <button className="btn-primary px-6 py-3" disabled={blocked} onClick={() => nav('/checkout')}>Proceed to checkout</button>
      </div>
    </>
  );
}
