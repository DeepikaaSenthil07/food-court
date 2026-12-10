import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BellRing, Check } from 'lucide-react';
import { Spinner, StatusBadge, Stars, VegMark } from '../components/ui';
import api, { errMsg } from '../api';
import { socket } from '../socket';
import { dt, lineTotal, mmss, money, useCountdown } from '../utils';

const STEPS = ['pending', 'preparing', 'ready', 'collected'];

export default function OrderTracking() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const left = useCountdown(order && ['pending', 'preparing'].includes(order.status) ? order.estimatedReadyAt : null);

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => setNotFound(true));
    const h = (o) => o._id === id && setOrder(o);
    socket.on('order:updated', h);
    const resync = () => api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => {});
    socket.on('connect', resync);
    return () => { socket.off('order:updated', h); socket.off('connect', resync); };
  }, [id]);

  if (notFound) return <p className="card text-center">Order not found. <Link to="/orders" className="text-orange-600">Back to orders</Link></p>;
  if (!order) return <Spinner />;

  const stepIdx = STEPS.indexOf(order.status);
  const waiting = ['pending', 'preparing'].includes(order.status);

  const submitFeedback = async () => {
    if (!rating) return toast.error('Pick a star rating');
    setBusy(true);
    try {
      await api.post('/feedback', { orderId: order._id, rating, comment });
      setOrder({ ...order, feedbackGiven: true });
      toast.success('Thanks for your feedback!');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const askNotify = async () => {
    const r = await Notification.requestPermission();
    toast(r === 'granted' ? 'Alerts enabled' : 'Alerts blocked in your browser');
    setOrder({ ...order });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="card text-center">
        <p className="text-sm text-slate-500">Order</p>
        <p className="text-3xl font-extrabold">#{order.orderNumber}</p>
        <div className="mt-2 flex items-center justify-center gap-2"><StatusBadge status={order.status} /><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize dark:bg-slate-800">{order.mode}</span></div>

        {waiting && (
          <div className="mt-5">
            {left > 0 ? (
              <>
                <p className="text-sm text-slate-500">Estimated time to ready</p>
                <p className="font-mono text-5xl font-bold text-orange-500">{mmss(left)}</p>
                <p className="mt-1 text-xs text-slate-500">This is an estimate. The food court confirms when it is actually ready.</p>
              </>
            ) : (
              <div className="rounded-xl bg-amber-50 p-4 dark:bg-amber-900/20">
                <p className="font-semibold text-amber-800 dark:text-amber-300">Timer finished. Waiting for the food court to confirm.</p>
                <p className="text-sm text-amber-700 dark:text-amber-400">You will be notified the moment it is marked ready.</p>
              </div>
            )}
          </div>
        )}
        {order.status === 'ready' && (
          <div className="mt-5 rounded-xl bg-green-50 p-4 dark:bg-green-900/20">
            <p className="text-xl font-bold text-green-700 dark:text-green-300">Your food is ready!</p>
            <p className="text-sm text-green-700 dark:text-green-400">Go to the collection counter and show order #{order.orderNumber}.</p>
          </div>
        )}
        {order.status === 'cancelled' && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">This order was cancelled and the amount refunded.</p>}
        {order.status === 'collected' && <p className="mt-5 text-sm text-slate-500">Collected {dt(order.collectedAt)}. Enjoy your meal!</p>}

        {order.status !== 'cancelled' && (
          <div className="mt-6 flex items-center justify-between">
            {STEPS.map((s, i) => (
              <div key={s} className="flex flex-1 flex-col items-center">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i <= stepIdx ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-slate-700'}`}>{i < stepIdx ? <Check className="h-4 w-4" /> : i + 1}</div>
                <span className="mt-1 text-xs capitalize">{s}</span>
              </div>
            ))}
          </div>
        )}
        {waiting && 'Notification' in window && Notification.permission === 'default' && (
          <button onClick={askNotify} className="btn-outline mt-5"><BellRing className="h-4 w-4" /> Enable browser alerts</button>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Items</h2>
        <ul className="space-y-2 text-sm">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-2">
              <span className="flex items-center gap-2"><VegMark isVeg={it.isVeg} />{it.qty} × {it.name}{it.addOns?.length ? ` (+${it.addOns.map((a) => a.name).join(', ')})` : ''}</span>
              <span>{money(lineTotal(it))}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 font-bold dark:border-slate-700"><span>Paid ({order.paymentMethod?.toUpperCase()})</span><span>{money(order.total)}</span></div>
        <p className="mt-2 text-xs text-slate-500">Placed {dt(order.createdAt)}</p>
      </div>

      {order.status === 'collected' && !order.feedbackGiven && (
        <div className="card">
          <h2 className="mb-2 font-semibold">How was your order?</h2>
          <Stars value={rating} onChange={setRating} />
          <textarea className="input mt-3" rows={3} maxLength={500} placeholder="Tell us more (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn-primary mt-3" disabled={busy} onClick={submitFeedback}>Submit feedback</button>
        </div>
      )}
      <Link to="/menu" className="btn-outline w-full">Order something else</Link>
    </div>
  );
}
