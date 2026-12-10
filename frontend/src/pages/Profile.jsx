import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Empty, PageTitle, Spinner } from '../components/ui';
import { OrderList, useMyOrders } from './Orders';

function History() {
  const orders = useMyOrders();
  return (
    <>
      <h2 className="mb-3 mt-6 text-lg font-semibold">Order history</h2>
      {!orders ? <Spinner className="py-6" /> : !orders.length ? <Empty>No orders yet.</Empty> : (
        <>
          <OrderList orders={orders.slice(0, 5)} />
          {orders.length > 5 && <Link to="/orders" className="mt-3 block text-center text-sm text-orange-600 hover:underline">View all {orders.length} orders</Link>}
        </>
      )}
    </>
  );
}

export default function Profile() {
  const { user, college } = useAuth();
  const rows = [['Name', user.name], ['Email', user.email], ['Role', user.role], ['College', college?.name]];
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>Profile</PageTitle>
      <div className="card">
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k}><dt className="text-xs uppercase tracking-wide text-slate-500">{k}</dt><dd className="font-medium break-words">{v}</dd></div>
          ))}
        </dl>
      </div>
      {['student', 'faculty'].includes(user.role) && <History />}
    </div>
  );
}
