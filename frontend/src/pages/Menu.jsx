import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import MenuCard from '../components/MenuCard';
import { Empty, PageTitle, Spinner } from '../components/ui';
import { useMenu } from '../context/MenuContext';
import { useCart } from '../context/CartContext';
import { money } from '../utils';

export default function Menu() {
  const { items, loading } = useMenu();
  const { count, total } = useCart();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [diet, setDiet] = useState('all');
  const [sort, setSort] = useState('default');

  const categories = useMemo(() => ['All', ...new Set(items.map((i) => i.category))], [items]);

  const shown = useMemo(() => {
    let list = items.filter((i) => {
      if (cat !== 'All' && i.category !== cat) return false;
      if (diet === 'veg' && !i.isVeg) return false;
      if (diet === 'nonveg' && i.isVeg) return false;
      const s = q.trim().toLowerCase();
      return !s || i.name.toLowerCase().includes(s) || i.description?.toLowerCase().includes(s);
    });
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [items, q, cat, diet, sort]);

  return (
    <>
      <PageTitle>What would you like to eat?</PageTitle>

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={diet} onChange={(e) => setDiet(e.target.value)}>
          <option value="all">Veg & Non-veg</option>
          <option value="veg">Veg only</option>
          <option value="nonveg">Non-veg only</option>
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="default">Sort: Default</option>
          <option value="low">Price: Low to high</option>
          <option value="high">Price: High to low</option>
          <option value="name">Name A-Z</option>
        </select>
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm ${cat === c ? 'border-orange-500 bg-orange-500 text-white' : 'border-slate-300 dark:border-slate-700'}`}>{c}</button>
        ))}
      </div>

      {loading && !items.length ? <Spinner /> : !shown.length ? (
        <Empty>{items.length ? 'No dishes match your filters.' : 'The menu is empty. The food court has not added items yet.'}</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((i) => <MenuCard key={i._id} item={i} />)}
        </div>
      )}

      {count > 0 && (
        <Link to="/cart" className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-md items-center justify-between rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white shadow-lg">
          <span className="flex items-center gap-2"><ShoppingCart className="h-5 w-5" /> {count} item{count > 1 ? 's' : ''}</span>
          <span>{money(total)} · View cart</span>
        </Link>
      )}
    </>
  );
}
