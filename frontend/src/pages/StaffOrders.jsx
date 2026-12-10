import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Package, Utensils } from 'lucide-react';
import { Empty, PageTitle, Spinner, StatusBadge, VegMark } from '../components/ui';
import { useStaffOrders } from '../context/StaffOrdersContext';
import api, { errMsg } from '../api';
import { dt, mmss, useCountdown } from '../utils';

const NEXT = {
  pending: [['preparing', 'Start preparing', 'btn-primary']],
  preparing: [['ready', 'Confirm ready', 'btn-primary']],
  ready: [['collected', 'Handed over', 'btn-primary']],
};

function OrderCard({ o, onAction, readOnly }) {
  const left = useCountdown(['pending', 'preparing'].includes(o.status) ? o.estimatedReadyAt : null);
  const timerUp = ['pending', 'preparing'].includes(o.status) && left === 0;
  return (
    <div className={`card ${timerUp ? 'ring-2 ring-amber-400' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xl font-extrabold">#{o.orderNumber}</p>
          <p className="text-sm text-slate-500">{o.customerName} · <span className="capitalize">{o.customerRole}</span></p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={o.status} />
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${o.mode === 'parcel' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {o.mode === 'parcel' ? <Package className="h-3 w-3" /> : <Utensils className="h-3 w-3" />} {o.mode}
          </span>
        </div>
      </div>

      <ul className="my-3 space-y-1 text-sm">
        {o.items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            <VegMark isVeg={it.isVeg} /><b>{it.qty}×</b> {it.name}
            {it.addOns?.length > 0 && <span className="text-xs text-slate-500">(+{it.addOns.map((a) => a.name).join(', ')})</span>}
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{dt(o.createdAt)}</span>
        {['pending', 'preparing'].includes(o.status) && (timerUp
          ? <span className="font-semibold text-amber-600">Timer up. Is it ready?</span>
          : <span className="font-mono">ETA {mmss(left)}</span>)}
      </div>

      {!readOnly && (
        <div className="mt-3 flex flex-wrap gap-2">
          {NEXT[o.status]?.map(([to, label, cls]) => <button key={to} className={`${cls} flex-1`} onClick={() => onAction(o, to)}>{label}</button>)}
          {['pending', 'preparing', 'ready'].includes(o.status) && (
            <button className="btn-outline text-red-600" onClick={() => window.confirm(`Cancel order #${o.orderNumber} and refund?`) && onAction(o, 'cancelled')}>Cancel</button>
          )}
        </div>
      )}
    </div>
  );
}

export default function StaffOrders() {
  const { orders, reload } = useStaffOrders();
  const [tab, setTab] = useState('active');
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (tab !== 'done') return;
    setDone(null);
    api.get('/orders/staff?scope=done').then((r) => setDone(r.data)).catch(() => setDone([]));
  }, [tab]);

  const act = async (o, status) => {
    try {
      await api.patch(`/orders/${o._id}/status`, { status });
      if (status === 'ready') toast.success(`#${o.orderNumber} marked ready. Customer notified.`);
    } catch (err) {
      toast.error(errMsg(err));
      reload();
    }
  };

  const col = (s) => orders.filter((o) => o.status === s);
  const cols = [['pending', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready for pick-up']];

  return (
    <>
      <PageTitle right={
        <div className="flex rounded-lg border border-slate-300 p-0.5 dark:border-slate-700">
          {[['active', 'Live queue'], ['done', 'Done (24h)']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1 text-sm ${tab === k ? 'bg-orange-500 text-white' : ''}`}>{l}</button>
          ))}
        </div>
      }>Order queue</PageTitle>

      {tab === 'active' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {cols.map(([s, title]) => (
            <section key={s}>
              <h2 className="mb-2 font-semibold">{title} <span className="text-slate-400">({col(s).length})</span></h2>
              <div className="space-y-3">
                {col(s).length ? col(s).map((o) => <OrderCard key={o._id} o={o} onAction={act} />) : <Empty>Nothing here</Empty>}
              </div>
            </section>
          ))}
        </div>
      ) : !done ? <Spinner /> : !done.length ? <Empty>No completed orders in the last 24 hours.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{done.map((o) => <OrderCard key={o._id} o={o} readOnly />)}</div>
      )}
    </>
  );
}
