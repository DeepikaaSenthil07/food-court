import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, PageTitle, Spinner, StatusBadge } from '../components/ui';
import api from '../api';
import { socket } from '../socket';
import { dt, money } from '../utils';

export function OrderList({ orders }) {
  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <Link key={o._id} to={`/orders/${o._id}`} className="card block hover:border-orange-400">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><span className="font-bold">#{o.orderNumber}</span><StatusBadge status={o.status} /></div>
            <span className="font-semibold">{money(o.total)}</span>
          </div>
          <p className="mt-1 truncate text-sm text-slate-500">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
          <p className="mt-1 text-xs text-slate-400">{dt(o.createdAt)} · {o.mode}</p>
        </Link>
      ))}
    </div>
  );
}

export function useMyOrders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    const load = () => api.get('/orders/mine').then((r) => setOrders(r.data)).catch(() => setOrders([]));
    load();
    const h = (o) => setOrders((p) => p && p.map((x) => (x._id === o._id ? o : x)));
    socket.on('order:updated', h);
    return () => socket.off('order:updated', h);
  }, []);
  return orders;
}

export default function Orders() {
  const orders = useMyOrders();
  return (
    <>
      <PageTitle>My orders</PageTitle>
      {!orders ? <Spinner /> : !orders.length ? <Empty>No orders yet. <Link to="/menu" className="text-orange-600 hover:underline">Order now</Link></Empty> : <OrderList orders={orders} />}
    </>
  );
}
