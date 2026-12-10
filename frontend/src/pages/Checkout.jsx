import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Package, QrCode, Smartphone, Utensils, Wallet } from 'lucide-react';
import { PageTitle } from '../components/ui';
import { useCart } from '../context/CartContext';
import api, { errMsg } from '../api';
import { lineTotal, money } from '../utils';

const METHODS = [['upi', 'UPI', Smartphone], ['card', 'Debit / Credit card', CreditCard], ['wallet', 'Wallet', Wallet], ['qr', 'QR code', QrCode]];

export default function Checkout() {
  const { lines, total, clear } = useCart();
  const nav = useNavigate();
  const [mode, setMode] = useState('dine-in');
  const [method, setMethod] = useState('upi');
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!lines.length && !busy) return <Navigate to="/menu" replace />;

  const pay = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/orders/checkout', {
        items: lines.map((l) => ({ menuItemId: l.menuItemId, qty: l.qty, addOns: l.addOns })),
        mode, paymentMethod: method, simulateFailure: fail,
      });
      clear();
      toast.success('Payment successful');
      nav(`/orders/${data._id}`, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  const Option = ({ active, onClick, icon: Icon, label }) => (
    <button type="button" onClick={onClick} className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left ${active ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10' : 'border-slate-200 dark:border-slate-700'}`}>
      <Icon className="h-5 w-5 text-orange-500" /><span className="font-medium">{label}</span>
    </button>
  );

  return (
    <>
      <PageTitle>Checkout</PageTitle>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="card">
            <h2 className="mb-3 font-semibold">How will you have it?</h2>
            <div className="grid grid-cols-2 gap-3">
              <Option active={mode === 'dine-in'} onClick={() => setMode('dine-in')} icon={Utensils} label="Dine-in" />
              <Option active={mode === 'parcel'} onClick={() => setMode('parcel')} icon={Package} label="Parcel" />
            </div>
          </div>
          <div className="card">
            <h2 className="mb-3 font-semibold">Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map(([id, label, Icon]) => <Option key={id} active={method === id} onClick={() => setMethod(id)} icon={Icon} label={label} />)}
            </div>
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
              Demo payment gateway: no real money is charged and you do not need to enter any card or UPI details.
            </p>
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} className="accent-orange-500" />
              Simulate a failed payment (demo)
            </label>
          </div>
        </div>

        <div className="card h-fit">
          <h2 className="mb-3 font-semibold">Order summary</h2>
          <ul className="space-y-2 text-sm">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-2">
                <span>{l.qty} × {l.name}{l.addOns.length ? ` (+${l.addOns.map((a) => a.name).join(', ')})` : ''}</span>
                <span>{money(lineTotal(l))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-bold dark:border-slate-700"><span>Total</span><span>{money(total)}</span></div>
          <button className="btn-primary mt-4 w-full py-3" disabled={busy} onClick={pay}>{busy ? 'Processing payment…' : `Pay ${money(total)}`}</button>
        </div>
      </div>
    </>
  );
}
