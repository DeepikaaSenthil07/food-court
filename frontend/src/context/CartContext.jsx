import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { lineTotal } from '../utils';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const lineKey = (id, addOns) => `${id}|${addOns.map((a) => a.name).sort().join(',')}`;

export function CartProvider({ children }) {
  const { user } = useAuth();
  const storeKey = user ? `cart:${user.id}` : null;
  const [lines, setLines] = useState([]);

  useEffect(() => {
    if (!storeKey) return setLines([]);
    try { setLines(JSON.parse(localStorage.getItem(storeKey)) || []); } catch { setLines([]); }
  }, [storeKey]);

  // Persist inside the updater so switching users can never overwrite another user's cart
  const update = (fn) =>
    setLines((prev) => {
      const next = fn(prev);
      if (storeKey) localStorage.setItem(storeKey, JSON.stringify(next));
      return next;
    });

  const add = (item, addOns = []) =>
    update((prev) => {
      const key = lineKey(item._id, addOns);
      if (prev.some((l) => l.key === key)) return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { key, menuItemId: item._id, name: item.name, price: item.price, image: item.image, isVeg: item.isVeg, addOns, qty: 1 }];
    });
  const inc = (key) => update((prev) => prev.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)));
  const dec = (key) => update((prev) => prev.flatMap((l) => (l.key !== key ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [])));
  const remove = (key) => update((prev) => prev.filter((l) => l.key !== key));
  const clear = () => update(() => []);

  const qtyOf = (id) => lines.filter((l) => l.menuItemId === id).reduce((s, l) => s + l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  return <CartContext.Provider value={{ lines, add, inc, dec, remove, clear, qtyOf, count, total }}>{children}</CartContext.Provider>;
}
