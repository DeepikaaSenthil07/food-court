import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Empty, PageTitle, Spinner, StatusBadge } from '../components/ui';
import api from '../api';
import { dt, money } from '../utils';

const COLS = [['orderNumber', 'Order'], ['customerName', 'Customer'], ['total', 'Amount'], ['status', 'Status'], ['createdAt', 'Placed']];

export default function AdminOrders() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [dir, setDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => { setPage(1); }, [search, status, sort, dir]);

  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/reports/orders', { params: { search, status, sort, dir, page } }).then((r) => setData(r.data)).catch(() => setData({ orders: [], total: 0, pages: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search, status, sort, dir, page]);

  const toggle = (k) => { if (sort === k) setDir(dir === 'asc' ? 'desc' : 'asc'); else { setSort(k); setDir('asc'); } };

  return (
    <>
      <PageTitle>Transactions</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input min-w-[220px] flex-1" placeholder="Search by order #, customer or item" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['pending', 'preparing', 'ready', 'collected', 'cancelled'].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      {!data ? <Spinner /> : !data.orders.length ? <Empty>No orders found.</Empty> : (
        <>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  {COLS.map(([k, l]) => (
                    <th key={k} className="cursor-pointer whitespace-nowrap px-4 py-3" onClick={() => toggle(k)}>
                      <span className="inline-flex items-center gap-1">{l}{sort === k && (dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</span>
                    </th>
                  ))}
                  <th className="px-4 py-3">Items</th><th className="px-4 py-3">Payment</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 font-semibold">#{o.orderNumber}</td>
                    <td className="px-4 py-3">{o.customerName}<span className="block text-xs capitalize text-slate-500">{o.customerRole}</span></td>
                    <td className="px-4 py-3">{money(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3">{dt(o.createdAt)}</td>
                    <td className="max-w-[220px] truncate px-4 py-3" title={o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}>{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</td>
                    <td className="px-4 py-3 uppercase">{o.paymentMethod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-slate-500">{data.total} order(s)</span>
            <div className="flex items-center gap-2">
              <button className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
